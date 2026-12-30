import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { err, makeError, ok, type Result } from '@shared/result';
import {
  inferVisualStructures,
  type ParsedTestInputs,
} from '@shared/structureInference';
import type {
  DryRunRequest,
  ExecutionTrace,
  LanguageCapability,
  TraceStep,
} from '@shared/types';
import { detectBinary, runProcess, type LanguageAdapter } from './base';

interface RawJsStep {
  readonly line: number;
  readonly text: string;
}

interface RawJsPayload {
  readonly ok: boolean;
  readonly entryPoint?: string;
  readonly returnValue?: unknown;
  readonly inputsBefore?: unknown;
  readonly inputsAfter?: unknown;
  readonly truncated?: boolean;
  readonly ambiguousEntry?: boolean;
  readonly logs?: readonly string[];
  readonly lineSteps?: readonly RawJsStep[];
  readonly errorType?: string;
  readonly errorMessage?: string;
}

function instrumentJsLines(userCode: string): string {
  const lines: string[] = userCode.split('\n');
  let braceDepth = 0;
  let inClassBodyDepth: number | null = null;
  let prevNonEmptyTrimmed = '';
  const out: string[] = [];

  for (let i = 0; i < lines.length; i += 1) {
    const raw: string = lines[i] ?? '';
    const trimmed: string = raw.trim();
    const opens: number = (raw.match(/\{/g) ?? []).length;
    const closes: number = (raw.match(/\}/g) ?? []).length;

    if (/\bclass\s+[a-zA-Z_$][\w$]*/.test(trimmed) && trimmed.includes('{')) {
      inClassBodyDepth = braceDepth + 1;
    }

    const insideClassFieldLevel: boolean =
      inClassBodyDepth !== null && braceDepth === inClassBodyDepth;

    const precededByBracelessControl: boolean =
      /^(if|else\s+if|for|while)\s*\(.*\)\s*$/.test(prevNonEmptyTrimmed) ||
      /^else\s*$/.test(prevNonEmptyTrimmed);

    const isExecutableStatement: boolean =
      braceDepth > 0 &&
      !insideClassFieldLevel &&
      trimmed.length > 0 &&
      !trimmed.startsWith('//') &&
      !trimmed.startsWith('/*') &&
      !trimmed.startsWith('*') &&
      !trimmed.startsWith('}') &&
      !trimmed.startsWith('else') &&
      !trimmed.startsWith('catch') &&
      !trimmed.startsWith('finally') &&
      !trimmed.startsWith('case ') &&
      !trimmed.startsWith('default:') &&
      !/^(for|while|if|switch)\s*\(.*\)\s*$/.test(trimmed);

    if (isExecutableStatement && !trimmed.endsWith('{')) {
      const escaped: string = trimmed.replace(/\\/g, '\\\\').replace(/"/g, '\\"');
      if (precededByBracelessControl) {
        out.push(`{ __trace(${i + 1}, "${escaped}"); ${raw} }`);
      } else {
        out.push(`__trace(${i + 1}, "${escaped}"); ${raw}`);
      }
    } else {
      out.push(raw);
    }

    if (trimmed.length > 0) {
      prevNonEmptyTrimmed = trimmed;
    }
    braceDepth = Math.max(0, braceDepth + opens - closes);
    if (inClassBodyDepth !== null && braceDepth < inClassBodyDepth) {
      inClassBodyDepth = null;
    }
  }

  return out.join('\n');
}

function buildJsHarness(
  ext: '.mjs' | '.mts',
  instrumentedCode: string,
  structureHint: DryRunRequest['structureHint'],
): string {
  return `
import fs from 'node:fs';
import { pathToFileURL } from 'node:url';

const userPath = process.argv[2];
const inputPath = process.argv[3];
const inputSpec = JSON.parse(fs.readFileSync(inputPath, 'utf-8'));
const structureHint = ${JSON.stringify(structureHint ?? 'auto')};

const logs = [];
const lineSteps = [];
const origLog = console.log;
console.log = (...args) => {
  logs.push(args.map((a) => typeof a === 'string' ? a : JSON.stringify(a)).join(' '));
};

let traceTruncated = false;
globalThis.__trace = (line, text) => {
  if (lineSteps.length < 300) {
    lineSteps.push({ line, text });
  } else {
    traceTruncated = true;
  }
};

function rawParamsOf(fn) {
  const src = String(fn);
  const arrowSingle = src.match(/^[a-zA-Z_$][\\w$]*\\s*=>/);
  if (arrowSingle) return [src.slice(0, src.indexOf('=')).trim()];
  const open = src.indexOf('(');
  if (open === -1) return [];
  let depth = 0;
  let close = -1;
  for (let i = open; i < src.length; i += 1) {
    if (src[i] === '(') depth += 1;
    else if (src[i] === ')') {
      depth -= 1;
      if (depth === 0) { close = i; break; }
    }
  }
  if (close === -1) return [];
  const inner = src.slice(open + 1, close);
  const parts = [];
  let current = '';
  let nesting = 0;
  let quote = null;
  for (const ch of inner) {
    if (quote !== null) {
      if (ch === quote) quote = null;
      current += ch;
      continue;
    }
    if (ch === '"' || ch === "'" || ch === String.fromCharCode(96)) { quote = ch; current += ch; continue; }
    if (ch === '(' || ch === '[' || ch === '{') nesting += 1;
    if (ch === ')' || ch === ']' || ch === '}') nesting -= 1;
    if (ch === ',' && nesting === 0) { parts.push(current); current = ''; continue; }
    current += ch;
  }
  if (current.trim().length > 0) parts.push(current);
  return parts;
}

// The parameter list as names, plus whether each one has a default. A destructuring
// pattern gives no usable name, so the simple flag says whether the signature can be
// bound by name at all.
function paramSpecsOf(fn) {
  const parts = rawParamsOf(fn);
  const names = [];
  const hasDefault = [];
  let simple = true;
  let rest = false;
  for (const rawPart of parts) {
    let text = rawPart.trim();
    if (text.startsWith('...')) {
      rest = true;
      text = text.slice(3).trim();
    }
    // Find a top-level '=' that starts a default value. A function type in an annotation
    // has an '=>' too, so skip it.
    let eq = -1;
    let depth = 0;
    let quote = null;
    for (let i = 0; i < text.length; i += 1) {
      const ch = text[i];
      if (quote !== null) {
        if (ch === quote) quote = null;
        continue;
      }
      if (ch === '"' || ch === "'" || ch === String.fromCharCode(96)) { quote = ch; continue; }
      if (ch === '(' || ch === '[' || ch === '{') depth += 1;
      else if (ch === ')' || ch === ']' || ch === '}') depth -= 1;
      else if (ch === '=' && depth === 0 && text[i + 1] !== '>') { eq = i; break; }
    }
    const decl = eq === -1 ? text : text.slice(0, eq);
    const name = decl.split(':')[0].trim().replace(/\\?$/, '').trim();
    if (!/^[a-zA-Z_$][\\w$]*$/.test(name)) simple = false;
    names.push(name);
    hasDefault.push(eq !== -1);
  }
  return { names, hasDefault, simple, rest };
}

function paramNamesOf(fn) {
  return paramSpecsOf(fn).names;
}

function pickEntry(candidates, inputSpec) {
  if (candidates.length === 0) return null;
  const named = inputSpec.kind === 'named';
  const provided = named ? Object.keys(inputSpec.args) : [];
  const arity = named ? provided.length : inputSpec.args.length;
  // Count parameters from the parsed signature, not fn.length: fn.length stops at the
  // first default value, so (a, b = 1) would look like a one-parameter function.
  const decorated = candidates.map((candidate) => ({ candidate, names: paramNamesOf(candidate.fn) }));
  const decide = (matches) =>
    matches.length === 0
      ? null
      : { ...matches[0].candidate, ambiguous: matches.length > 1 };

  // 1. An exact match: the same parameters, in the same number.
  const exact = decorated.filter((entry) =>
    named
      ? entry.names.length === provided.length && provided.every((name) => entry.names.includes(name))
      : entry.names.length === arity,
  );
  const byExact = decide(exact);
  if (byExact !== null) return byExact;

  // 2. A superset that can lean on default values, e.g. (a, b = 1) for a = 5.
  if (named) {
    const superset = decorated.filter(
      (entry) => entry.names.length > provided.length && provided.every((name) => entry.names.includes(name)),
    );
    const bySuperset = decide(superset);
    if (bySuperset !== null) return bySuperset;
  }

  // 3. Same number of parameters, by name count.
  const byArity = decide(decorated.filter((entry) => entry.names.length === arity));
  if (byArity !== null) return byArity;

  // 4. Nothing matched: definition order, and say the pick was a guess.
  return { ...decorated[0].candidate, ambiguous: candidates.length > 1 };
}

function buildTree(values) {
  if (!Array.isArray(values) || values.length === 0 || values[0] === null || values[0] === undefined) return null;
  const root = { val: values[0], left: null, right: null };
  const queue = [root];
  let i = 1;
  while (queue.length > 0 && i < values.length) {
    const node = queue.shift();
    const left = values[i];
    i += 1;
    if (left !== null && left !== undefined) {
      node.left = { val: left, left: null, right: null };
      queue.push(node.left);
    }
    const right = values[i];
    i += 1;
    if (right !== null && right !== undefined) {
      node.right = { val: right, left: null, right: null };
      queue.push(node.right);
    }
  }
  return root;
}

function buildList(values) {
  if (!Array.isArray(values) || values.length === 0) return null;
  const dummy = { val: 0, next: null };
  let current = dummy;
  for (const value of values) {
    current.next = { val: value, next: null };
    current = current.next;
  }
  return dummy.next;
}

function wrapArgument(name, value) {
  if (!Array.isArray(value)) return value;
  // An explicit topic from the UI wins over the parameter name: p and q are ordinary
  // arrays in plenty of problems.
  if (structureHint === 'tree') return buildTree(value);
  if (structureHint === 'linked_list') return buildList(value);
  if (structureHint === 'array') return value;
  if (['root', 'p', 'q', 'subRoot'].includes(name)) return buildTree(value);
  if (['head', 'l1', 'l2', 'list1', 'list2'].includes(name)) return buildList(value);
  return value;
}

let safeJsonTruncated = false;

function safeJson(value, depth) {
  const level = depth || 0;
  if (level > 8) {
    safeJsonTruncated = true;
    if (Array.isArray(value)) return '[Array]';
    return typeof value === 'object' && value !== null ? '[Object]' : String(value);
  }
  if (value === null || value === undefined) return null;
  const type = typeof value;
  if (type === 'boolean' || type === 'number' || type === 'string') return value;
  if (type === 'bigint') return String(value);
  if (Array.isArray(value)) {
    if (value.length > 200) safeJsonTruncated = true;
    return value.slice(0, 200).map((item) => safeJson(item, level + 1));
  }
  if (value instanceof Set) {
    const items = Array.from(value);
    if (items.length > 200) safeJsonTruncated = true;
    return items.slice(0, 200).map((item) => safeJson(item, level + 1));
  }
  if (value instanceof Map) {
    const mapped = {};
    let count = 0;
    for (const [key, item] of value.entries()) {
      if (count >= 100) { safeJsonTruncated = true; break; }
      count += 1;
      mapped[String(key)] = safeJson(item, level + 1);
    }
    return mapped;
  }
  if (type === 'object') {
    if (value.val !== undefined && ('left' in value || 'right' in value)) {
      return {
        __type: 'TreeNode',
        val: safeJson(value.val, level + 1),
        left: safeJson(value.left === undefined ? null : value.left, level + 1),
        right: safeJson(value.right === undefined ? null : value.right, level + 1),
      };
    }
    if (value.val !== undefined && 'next' in value) {
      const nodes = [];
      const seen = new Set();
      let current = value;
      while (current !== null && current !== undefined) {
        if (seen.has(current)) break;
        if (nodes.length >= 100) { safeJsonTruncated = true; break; }
        seen.add(current);
        nodes.push(safeJson(current.val, level + 1));
        current = current.next;
      }
      return { __type: 'ListNode', nodes };
    }
    const plain = {};
    let count = 0;
    for (const key of Object.keys(value)) {
      if (count >= 100) { safeJsonTruncated = true; break; }
      count += 1;
      plain[key] = safeJson(value[key], level + 1);
    }
    return plain;
  }
  return String(value);
}

async function run() {
  try {
    const userCode = ${JSON.stringify(instrumentedCode)};
    const wrappedPath = userPath.replace(/\\.(mjs|mts)$/, '.wrapped.${ext.slice(1)}');

    const exportNames = [];
    const fnRegex = /(?:function\\s+([a-zA-Z_$][\\w$]*)|(?:const|let|var)\\s+([a-zA-Z_$][\\w$]*)\\s*=\\s*(?:function|\\([^)]*\\)\\s*=>|[a-zA-Z_$][\\w$]*\\s*=>))/g;
    let m;
    while ((m = fnRegex.exec(userCode)) !== null) {
      const name = m[1] || m[2];
      if (name && !exportNames.includes(name)) exportNames.push(name);
    }
    const hasSolutionClass = /class\\s+Solution\\b/.test(userCode);
    const exportsList = [...exportNames, ...(hasSolutionClass ? ['Solution'] : [])];
    const exportFooter = exportsList.length > 0
      ? \`\\nexport { \${exportsList.join(', ')} };\\n\`
      : '';

    fs.writeFileSync(wrappedPath, userCode + exportFooter, 'utf-8');
    const mod = await import(pathToFileURL(wrappedPath).href);

    const candidates = [];

    if (typeof mod.Solution === 'function') {
      const sol = new mod.Solution();
      const proto = Object.getPrototypeOf(sol);
      for (const name of Object.getOwnPropertyNames(proto)) {
        if (name === 'constructor') continue;
        if (typeof sol[name] !== 'function') continue;
        candidates.push({ name: 'Solution.' + name, fn: sol[name], receiver: sol });
      }
    }

    if (candidates.length === 0) {
      for (const name of exportNames) {
        if (typeof mod[name] === 'function') {
          candidates.push({ name, fn: mod[name], receiver: undefined });
        }
      }
    }

    const chosen = pickEntry(candidates, inputSpec);

    if (chosen === null) {
      origLog(JSON.stringify({
        ok: false,
        errorType: 'INVALID_INPUT',
        errorMessage: 'No Solution method or top-level function found in code.'
      }));
      return;
    }

    const specs = paramSpecsOf(chosen.fn);
    const paramNames = specs.names;
    let args;
    if (inputSpec.kind === 'named') {
      if (!specs.simple) {
        // A destructuring pattern gives no parameter names to bind by, so the test case
        // values keep their order.
        args = Object.values(inputSpec.args);
      } else {
        const unknownNames = Object.keys(inputSpec.args).filter((name) => !paramNames.includes(name));
        if (unknownNames.length > 0) {
          origLog(JSON.stringify({
            ok: false,
            errorType: 'INVALID_INPUT',
            errorMessage: 'The test case sets ' + unknownNames.map((name) => "'" + name + "'").join(', ') +
              ', which ' + chosen.name + ' does not take' +
              (paramNames.length === 0 ? ' (it takes no parameters).' : ' (parameters: ' + paramNames.join(', ') + ').')
          }));
          return;
        }
        const missingNames = paramNames.filter((name, index) =>
          !Object.prototype.hasOwnProperty.call(inputSpec.args, name) && !specs.hasDefault[index]);
        if (missingNames.length > 0) {
          origLog(JSON.stringify({
            ok: false,
            errorType: 'INVALID_INPUT',
            errorMessage: 'The test case does not set ' + missingNames.map((name) => "'" + name + "'").join(', ') +
              ', which ' + chosen.name + ' needs.'
          }));
          return;
        }
        // Bind by name in the order the signature declares them. An omitted parameter with a
        // default is passed as undefined so the default applies, instead of the remaining
        // values shifting left into the wrong parameters.
        args = paramNames.map((name) => inputSpec.args[name]);
        if (specs.rest) {
          while (args.length > 0 && args[args.length - 1] === undefined) args.pop();
        }
      }
    } else {
      args = inputSpec.args;
    }

    const wrappedArgs = args.map((value, index) =>
      wrapArgument(paramNames[index] === undefined ? '' : paramNames[index], value),
    );
    // Snapshot the arguments before the call: a solution that mutates its input (in-place
    // reversal, in-place tree flips) would otherwise make the entering step show the result
    // as if it were the starting position.
    const inputsBefore = safeJson(wrappedArgs, 0);
    const result = await chosen.fn.apply(chosen.receiver, wrappedArgs);
    const returnValue = safeJson(result, 0);
    const inputsAfter = safeJson(wrappedArgs, 0);
    origLog(JSON.stringify({
      ok: true,
      entryPoint: chosen.name,
      ambiguousEntry: chosen.ambiguous === true,
      returnValue,
      inputsBefore,
      inputsAfter,
      truncated: safeJsonTruncated || traceTruncated,
      logs,
      lineSteps
    }));
  } catch (err) {
    const isSyntax = err instanceof SyntaxError;
    origLog(JSON.stringify({
      ok: false,
      errorType: isSyntax ? 'SYNTAX_ERROR' : 'RUNTIME_ERROR',
      errorMessage: err instanceof Error ? err.name + ': ' + err.message : String(err)
    }));
  }
}

run();
`;
}

export function createJsTsAdapter(kind: 'javascript' | 'typescript'): LanguageAdapter {
  const label: string = kind === 'javascript' ? 'JavaScript (Node)' : 'TypeScript (Node)';

  return {
    id: kind,
    label,
    supportsLineTrace: false,

    async detect(): Promise<LanguageCapability> {
      const info = await detectBinary('node', ['--version']);
      return {
        id: kind,
        label,
        available: info.path !== null,
        binaryPath: info.path,
        version: info.version,
        supportsLineTrace: false,
      };
    },

    async execute(
      request: DryRunRequest,
      inputs: ParsedTestInputs,
    ): Promise<Result<ExecutionTrace>> {
      const tmpDir: string = await fs.mkdtemp(path.join(os.tmpdir(), 'algo-vis-js-'));
      const ext: '.mjs' | '.mts' = kind === 'typescript' ? '.mts' : '.mjs';

      try {
        const harnessPath: string = path.join(tmpDir, 'harness.mjs');
        const userPath: string = path.join(tmpDir, `solution${ext}`);
        const inputPath: string = path.join(tmpDir, 'inputs.json');

        const instrumented = instrumentJsLines(request.code);
        await Promise.all([
          fs.writeFile(harnessPath, buildJsHarness(ext, instrumented, request.structureHint), 'utf-8'),
          fs.writeFile(userPath, request.code, 'utf-8'),
          fs.writeFile(inputPath, JSON.stringify(inputs), 'utf-8'),
        ]);

        const nodeArgs: readonly string[] =
          kind === 'typescript'
            ? ['--experimental-strip-types', '--no-warnings', harnessPath, userPath, inputPath]
            : [harnessPath, userPath, inputPath];

        const proc = await runProcess('node', nodeArgs, {
          cwd: tmpDir,
          timeoutMs: 5000,
        });

        if (!proc.ok) {
          return proc;
        }

        const lines: string[] = proc.value.stdout.trim().split('\n').filter(Boolean);
        const lastLine: string = lines[lines.length - 1] ?? '';

        let payload: RawJsPayload;
        try {
          payload = JSON.parse(lastLine) as RawJsPayload;
        } catch (e: unknown) {
          const msg: string = e instanceof Error ? e.message : String(e);
          return err(
            makeError(
              'TRACE_PARSE_ERROR',
              `Failed to parse ${label} execution output.`,
              `${msg}\n${proc.value.stdout}\n${proc.value.stderr}`,
            ),
          );
        }

        if (!payload.ok) {
          const code =
            payload.errorType === 'SYNTAX_ERROR'
              ? 'SYNTAX_ERROR'
              : payload.errorType === 'INVALID_INPUT'
                ? 'INVALID_INPUT'
                : 'RUNTIME_ERROR';
          return err(makeError(code, payload.errorMessage ?? `${label} execution error.`));
        }

        const rawInputsObj: Record<string, unknown> =
          inputs.kind === 'named'
            ? { ...inputs.args }
            : Object.fromEntries(inputs.args.map((v, i) => [`arg${i}`, v]));

        const formattedInputs: Record<string, string> = {};
        for (const [k, v] of Object.entries(rawInputsObj)) {
          formattedInputs[k] = JSON.stringify(v);
        }

        const wrappedRecord = (raw: unknown): Record<string, unknown> | null =>
          Array.isArray(raw)
            ? Object.fromEntries(raw.map((value: unknown, index: number) => [`arg${index}`, value]))
            : raw !== undefined && raw !== null && typeof raw === 'object'
              ? (raw as Record<string, unknown>)
              : null;
        const beforeInputs: Record<string, unknown> = wrappedRecord(payload.inputsBefore) ?? rawInputsObj;
        const afterInputs: Record<string, unknown> = wrappedRecord(payload.inputsAfter) ?? beforeInputs;
        const previewTruncated: boolean = payload.truncated === true;
        const entryNote: string = payload.ambiguousEntry === true
          ? `Entering ${payload.entryPoint ?? 'solution'} with test case inputs (several functions matched, picked the closest)`
          : `Entering ${payload.entryPoint ?? 'solution'} with test case inputs`;

        const logs: readonly string[] = payload.logs ?? [];
        const lineSteps: readonly RawJsStep[] = payload.lineSteps ?? [];
        const steps: TraceStep[] = [
          {
            stepIndex: 0,
            line: 1,
            event: 'call',
            functionName: payload.entryPoint ?? 'solution',
            callStack: [payload.entryPoint ?? 'solution'],
            locals: formattedInputs,
            structures: inferVisualStructures(beforeInputs, request.structureHint),
            stdout: '',
            note: entryNote,
          },
          ...lineSteps.map((ls, idx): TraceStep => ({
            stepIndex: idx + 1,
            line: ls.line,
            event: 'line',
            functionName: payload.entryPoint ?? 'solution',
            callStack: [payload.entryPoint ?? 'solution'],
            locals: formattedInputs,
            structures: inferVisualStructures(beforeInputs, request.structureHint),
            stdout: '',
            note: `Line ${ls.line}: \`${ls.text}\``,
          })),
          {
            stepIndex: lineSteps.length + 1,
            line: 1,
            event: 'return',
            functionName: payload.entryPoint ?? 'solution',
            callStack: [payload.entryPoint ?? 'solution'],
            locals: {
              ...formattedInputs,
              returnValue: JSON.stringify(payload.returnValue ?? null),
            },
            structures: inferVisualStructures(
              { ...afterInputs, result: payload.returnValue },
              request.structureHint,
            ),
            stdout: logs.join('\n'),
            note: previewTruncated
              ? `Returning ${JSON.stringify(payload.returnValue ?? null)} (preview truncated)`
              : `Returning ${JSON.stringify(payload.returnValue ?? null)}`,
          },
        ];

        return ok({
          language: kind,
          entryPoint: payload.entryPoint ?? 'solution',
          steps,
          returnValue: JSON.stringify(payload.returnValue ?? null),
          stdout: logs.join('\n'),
          durationMs: proc.value.durationMs,
          truncated: previewTruncated,
        });
      } finally {
        await fs.rm(tmpDir, { recursive: true, force: true }).catch(() => undefined);
      }
    },
  };
}
