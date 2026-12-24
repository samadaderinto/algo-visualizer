import { spawn } from 'node:child_process';
import { err, makeError, ok, type Result } from '@shared/result';
import type { ParsedTestInputs } from '@shared/structureInference';
import type {
  DryRunRequest,
  ExecutionTrace,
  LanguageCapability,
  LanguageId,
} from '@shared/types';

export interface ProcessOutput {
  readonly stdout: string;
  readonly stderr: string;
  readonly exitCode: number;
  readonly durationMs: number;
}

export interface LanguageAdapter {
  readonly id: LanguageId;
  readonly label: string;
  readonly supportsLineTrace: boolean;
  detect(): Promise<LanguageCapability>;
  execute(request: DryRunRequest, inputs: ParsedTestInputs): Promise<Result<ExecutionTrace>>;
}

export async function runProcess(
  command: string,
  args: readonly string[],
  options: { readonly cwd: string; readonly timeoutMs?: number },
): Promise<Result<ProcessOutput>> {
  const timeoutMs: number = options.timeoutMs ?? 5000;
  const startedAt: number = Date.now();

  return new Promise((resolve) => {
    const child = spawn(command, [...args], {
      cwd: options.cwd,
      shell: false,
      stdio: ['ignore', 'pipe', 'pipe'],
    });

    let stdout = '';
    let stderr = '';
    let settled = false;

    const timer = setTimeout(() => {
      if (settled) return;
      settled = true;
      child.kill('SIGKILL');
      resolve(
        err(
          makeError(
            'EXECUTION_TIMEOUT',
            `Execution timed out after ${timeoutMs}ms. Check for infinite loops.`,
          ),
        ),
      );
    }, timeoutMs);

    child.stdout.on('data', (chunk: Buffer) => {
      stdout += chunk.toString('utf-8');
    });

    child.stderr.on('data', (chunk: Buffer) => {
      stderr += chunk.toString('utf-8');
    });

    child.on('error', (spawnErr: Error) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      resolve(
        err(
          makeError(
            'TOOLCHAIN_MISSING',
            `Failed to launch "${command}".`,
            spawnErr.message,
          ),
        ),
      );
    });

    child.on('close', (code: number | null) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      resolve(
        ok({
          stdout,
          stderr,
          exitCode: code ?? 1,
          durationMs: Date.now() - startedAt,
        }),
      );
    });
  });
}

export async function detectBinary(
  binaryName: string,
  versionArgs: readonly string[] = ['--version'],
): Promise<{ readonly path: string | null; readonly version: string | null }> {
  const whichRes = await runProcess('which', [binaryName], {
    cwd: process.cwd(),
    timeoutMs: 2000,
  });

  if (!whichRes.ok || whichRes.value.exitCode !== 0) {
    return { path: null, version: null };
  }

  const binPath: string = whichRes.value.stdout.trim().split('\n')[0] ?? '';
  if (binPath.length === 0) {
    return { path: null, version: null };
  }

  const verRes = await runProcess(binPath, versionArgs, {
    cwd: process.cwd(),
    timeoutMs: 2000,
  });

  const versionLine: string | null = verRes.ok
    ? (verRes.value.stdout || verRes.value.stderr).trim().split('\n')[0] ?? null
    : null;

  return { path: binPath, version: versionLine };
}
