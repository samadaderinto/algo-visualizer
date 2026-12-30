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

function buildJsHarness(ext: '.mjs' | '.mts', instrumentedCode: string): string {
  return `
import fs from 'node:fs';
import { pathToFileURL } from 'node:url';

const userPath = process.argv[2];
const inputPath = process.argv[3];
const inputSpec = JSON.parse(fs.readFileSync(inputPath, 'utf-8'));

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

    let targetFn = null;
    let entryName = '';

    if (typeof mod.Solution === 'function') {
      const sol = new mod.Solution();
      const proto = Object.getPrototypeOf(sol);
      const methods = Object.getOwnPropertyNames(proto).filter((n) => n !== 'constructor' && typeof sol[n] === 'function');
      if (methods.length > 0) {
        entryName = 'Solution.' + methods[0];
        targetFn = sol[methods[0]].bind(sol);
      }
    }

    if (!targetFn) {
      for (const name of exportNames) {
        if (typeof mod[name] === 'function') {
          entryName = name;
          targetFn = mod[name];
          break;
        }
      }
    }

    if (!targetFn) {
      origLog(JSON.stringify({
        ok: false,
        errorType: 'INVALID_INPUT',
        errorMessage: 'No Solution method or top-level function found in code.'
      }));
      return;
    }

    let args;
    if (inputSpec.kind === 'named') {
      const sigMatch = targetFn.toString().match(/^[^(]*\\(([^)]*)\\)/);
      const paramNames = sigMatch
        ? sigMatch[1]
            .split(',')
            .map((p) => p.trim().split(/[:=]/)[0].trim())
            .filter(Boolean)
        : [];
      const hasAllParams =
        paramNames.length > 0 &&
        paramNames.every((name) => Object.prototype.hasOwnProperty.call(inputSpec.args, name));
      args = hasAllParams
        ? paramNames.map((name) => inputSpec.args[name])
        : Object.values(inputSpec.args);
    } else {
      args = inputSpec.args;
    }

    const result = await targetFn(...args);
    origLog(JSON.stringify({
      ok: true,
      entryPoint: entryName,
      returnValue: result ?? null,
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
          fs.writeFile(harnessPath, buildJsHarness(ext, instrumented), 'utf-8'),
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
            structures: inferVisualStructures(rawInputsObj, request.structureHint),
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
            structures: inferVisualStructures(rawInputsObj, request.structureHint),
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
              { ...rawInputsObj, result: payload.returnValue },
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
