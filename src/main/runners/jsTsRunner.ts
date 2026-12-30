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
  readonly inputs?: unknown;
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

globalThis.__trace = (line, text) => {
  if (lineSteps.length < 300) {
    lineSteps.push({ line, text });
  }
};

function paramNamesOf(fn) {
  const src = String(fn);
  const arrowSingle = src.match(/^[a-zA-Z_$][\w$]*\s*=>/);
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
  return parts.map((part) => part.trim().split(/[:=]/)[0].trim()).filter(Boolean);
}

function pickEntry(candidates, inputSpec) {
  if (candidates.length === 0) return null;
  const provided = inputSpec.kind === 'named' ? Object.keys(inputSpec.args) : [];
  if (provided.length > 0) {
    const byParams = candidates.filter((candidate) => {
      const names = paramNamesOf(candidate.fn);
      return names.length > 0 && provided.every((name) => names.includes(name));
    });
    if (byParams.length > 0) return byParams[0];
  }
  const arity = inputSpec.kind === 'named' ? Object.keys(inputSpec.args).length : inputSpec.args.length;
  const byArity = candidates.filter((candidate) => candidate.fn.length === arity);
  if (byArity.length > 0) return byArity[0];
  return candidates[0];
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
  if (structureHint === 'tree' || ['root', 'p', 'q', 'subRoot'].includes(name)) return buildTree(value);
  if (structureHint === 'linked_list' || ['head', 'l1', 'l2', 'list1', 'list2'].includes(name)) return buildList(value);
  return value;
}

function safeJson(value, depth) {
  const level = depth || 0;
  if (level > 4) return String(value);
  if (value === null || value === undefined) return null;
  const type = typeof value;
  if (type === 'boolean' || type === 'number' || type === 'string') return value;
  if (Array.isArray(value)) return value.slice(0, 60).map((item) => safeJson(item, level + 1));
  if (value instanceof Set) return Array.from(value).slice(0, 60).map((item) => safeJson(item, level + 1));
  if (value instanceof Map) {
    const mapped = {};
    let count = 0;
    for (const [key, item] of value.entries()) {
      if (count >= 40) break;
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
      while (current !== null && current !== undefined && nodes.length < 30) {
        if (seen.has(current)) break;
        seen.add(current);
        nodes.push(safeJson(current.val, level + 1));
        current = current.next;
      }
      return { __type: 'ListNode', nodes };
    }
    const plain = {};
    let count = 0;
    for (const key of Object.keys(value)) {
      if (count >= 40) break;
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
    const fnRegex = /(?:function\\s+([a-zA-Z_$][\\w$]*)|(?:const|let|var)\\s+([a-zA-Z_$][\\w$]*)\\s*=\\s*(?:function|\\([^)]*\\)\\s*=>))/g;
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

    const paramNames = paramNamesOf(chosen.fn);
    let args;
    if (inputSpec.kind === 'named') {
      const hasAllParams =
        paramNames.length > 0 &&
        paramNames.every((name) => Object.prototype.hasOwnProperty.call(inputSpec.args, name));
      args = hasAllParams
        ? paramNames.map((name) => inputSpec.args[name])
        : Object.values(inputSpec.args);
    } else {
      args = inputSpec.args;
    }

    const wrappedArgs = args.map((value, index) =>
      wrapArgument(paramNames[index] === undefined ? '' : paramNames[index], value),
    );
    const result = await chosen.fn.apply(chosen.receiver, wrappedArgs);
    origLog(JSON.stringify({
      ok: true,
      entryPoint: chosen.name,
      returnValue: safeJson(result, 0),
      inputs: safeJson(wrappedArgs, 0),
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

        const wrappedRecord: Record<string, unknown> | null = Array.isArray(payload.inputs)
          ? Object.fromEntries(payload.inputs.map((value: unknown, index: number) => [`arg${index}`, value]))
          : payload.inputs !== undefined && payload.inputs !== null && typeof payload.inputs === 'object'
            ? (payload.inputs as Record<string, unknown>)
            : null;
        const structureInputs: Record<string, unknown> = wrappedRecord ?? rawInputsObj;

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
            structures: inferVisualStructures(structureInputs, request.structureHint),
            stdout: '',
            note: `Entering ${payload.entryPoint ?? 'solution'} with test case inputs`,
          },
          ...lineSteps.map((ls, idx): TraceStep => ({
            stepIndex: idx + 1,
            line: ls.line,
            event: 'line',
            functionName: payload.entryPoint ?? 'solution',
            callStack: [payload.entryPoint ?? 'solution'],
            locals: formattedInputs,
            structures: inferVisualStructures(structureInputs, request.structureHint),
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
              { ...structureInputs, result: payload.returnValue },
              request.structureHint,
            ),
            stdout: logs.join('\n'),
            note: `Returning ${JSON.stringify(payload.returnValue ?? null)}`,
          },
        ];

        return ok({
          language: kind,
          entryPoint: payload.entryPoint ?? 'solution',
          steps,
          returnValue: JSON.stringify(payload.returnValue ?? null),
          stdout: logs.join('\n'),
          durationMs: proc.value.durationMs,
          truncated: false,
        });
      } finally {
        await fs.rm(tmpDir, { recursive: true, force: true }).catch(() => undefined);
      }
    },
  };
}
