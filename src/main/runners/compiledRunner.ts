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
  LanguageId,
  TraceStep,
} from '@shared/types';
import { detectBinary, runProcess, type LanguageAdapter } from './base';

interface CompiledLangSpec {
  readonly id: Exclude<LanguageId, 'python' | 'javascript' | 'typescript'>;
  readonly label: string;
  readonly binary: string;
  readonly versionArgs: readonly string[];
  readonly fileName: string;
  readonly compileCommand:
    | ((
        filePath: string,
        outDir: string,
      ) => {
        readonly cmd: string;
        readonly args: readonly string[];
      })
    | null;
  readonly runCommand: (filePath: string, outDir: string) => {
    readonly cmd: string;
    readonly args: readonly string[];
  };
}

const COMPILED_SPECS: readonly CompiledLangSpec[] = [
  {
    id: 'cpp',
    label: 'C++ (clang++)',
    binary: 'clang++',
    versionArgs: ['--version'],
    fileName: 'main.cpp',
    compileCommand: (filePath, outDir) => ({
      cmd: 'clang++',
      args: ['-std=c++17', '-O2', filePath, '-o', path.join(outDir, 'main')],
    }),
    runCommand: (_filePath, outDir) => ({
      cmd: path.join(outDir, 'main'),
      args: [],
    }),
  },
  {
    id: 'c',
    label: 'C (clang)',
    binary: 'clang',
    versionArgs: ['--version'],
    fileName: 'main.c',
    compileCommand: (filePath, outDir) => ({
      cmd: 'clang',
      args: ['-std=c11', '-O2', filePath, '-o', path.join(outDir, 'main')],
    }),
    runCommand: (_filePath, outDir) => ({
      cmd: path.join(outDir, 'main'),
      args: [],
    }),
  },
  {
    id: 'java',
    label: 'Java (javac/java)',
    binary: 'javac',
    versionArgs: ['-version'],
    fileName: 'Main.java',
    compileCommand: (filePath, outDir) => ({
      cmd: 'javac',
      args: ['-d', outDir, filePath],
    }),
    runCommand: (_filePath, outDir) => ({
      cmd: 'java',
      args: ['-cp', outDir, 'Main'],
    }),
  },
  {
    id: 'csharp',
    label: 'C# (dotnet)',
    binary: 'dotnet',
    versionArgs: ['--version'],
    fileName: 'Program.cs',
    compileCommand: null,
    runCommand: (filePath) => ({
      cmd: 'dotnet',
      args: ['script', filePath],
    }),
  },
  {
    id: 'go',
    label: 'Go',
    binary: 'go',
    versionArgs: ['version'],
    fileName: 'main.go',
    compileCommand: null,
    runCommand: (filePath) => ({
      cmd: 'go',
      args: ['run', filePath],
    }),
  },
  {
    id: 'rust',
    label: 'Rust (rustc)',
    binary: 'rustc',
    versionArgs: ['--version'],
    fileName: 'main.rs',
    compileCommand: (filePath, outDir) => ({
      cmd: 'rustc',
      args: [filePath, '-o', path.join(outDir, 'main')],
    }),
    runCommand: (_filePath, outDir) => ({
      cmd: path.join(outDir, 'main'),
      args: [],
    }),
  },
  {
    id: 'swift',
    label: 'Swift',
    binary: 'swift',
    versionArgs: ['--version'],
    fileName: 'main.swift',
    compileCommand: null,
    runCommand: (filePath) => ({
      cmd: 'swift',
      args: [filePath],
    }),
  },
  {
    id: 'kotlin',
    label: 'Kotlin (kotlinc)',
    binary: 'kotlinc',
    versionArgs: ['-version'],
    fileName: 'Main.kt',
    compileCommand: (filePath, outDir) => ({
      cmd: 'kotlinc',
      args: [filePath, '-include-runtime', '-d', path.join(outDir, 'main.jar')],
    }),
    runCommand: (_filePath, outDir) => ({
      cmd: 'java',
      args: ['-jar', path.join(outDir, 'main.jar')],
    }),
  },
  {
    id: 'dart',
    label: 'Dart',
    binary: 'dart',
    versionArgs: ['--version'],
    fileName: 'main.dart',
    compileCommand: null,
    runCommand: (filePath) => ({
      cmd: 'dart',
      args: ['run', filePath],
    }),
  },
  {
    id: 'php',
    label: 'PHP',
    binary: 'php',
    versionArgs: ['--version'],
    fileName: 'main.php',
    compileCommand: null,
    runCommand: (filePath) => ({
      cmd: 'php',
      args: [filePath],
    }),
  },
  {
    id: 'ruby',
    label: 'Ruby',
    binary: 'ruby',
    versionArgs: ['--version'],
    fileName: 'main.rb',
    compileCommand: null,
    runCommand: (filePath) => ({
      cmd: 'ruby',
      args: [filePath],
    }),
  },
  {
    id: 'scala',
    label: 'Scala',
    binary: 'scala',
    versionArgs: ['-version'],
    fileName: 'Main.scala',
    compileCommand: null,
    runCommand: (filePath) => ({
      cmd: 'scala',
      args: [filePath],
    }),
  },
  {
    id: 'racket',
    label: 'Racket',
    binary: 'racket',
    versionArgs: ['--version'],
    fileName: 'main.rkt',
    compileCommand: null,
    runCommand: (filePath) => ({
      cmd: 'racket',
      args: [filePath],
    }),
  },
  {
    id: 'erlang',
    label: 'Erlang (escript)',
    binary: 'escript',
    versionArgs: ['-version'],
    fileName: 'main.erl',
    compileCommand: null,
    runCommand: (filePath) => ({
      cmd: 'escript',
      args: [filePath],
    }),
  },
  {
    id: 'elixir',
    label: 'Elixir',
    binary: 'elixir',
    versionArgs: ['--version'],
    fileName: 'main.exs',
    compileCommand: null,
    runCommand: (filePath) => ({
      cmd: 'elixir',
      args: [filePath],
    }),
  },
];

export function createCompiledAdapters(): readonly LanguageAdapter[] {
  return COMPILED_SPECS.map((spec): LanguageAdapter => ({
    id: spec.id,
    label: spec.label,
    supportsLineTrace: false,

    async detect(): Promise<LanguageCapability> {
      const info = await detectBinary(spec.binary, spec.versionArgs);
      return {
        id: spec.id,
        label: spec.label,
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
      const info = await detectBinary(spec.binary, spec.versionArgs);
      if (info.path === null) {
        return err(
          makeError(
            'TOOLCHAIN_MISSING',
            `${spec.label} compiler/runtime (${spec.binary}) is not installed on this machine.`,
          ),
        );
      }

      const tmpDir: string = await fs.mkdtemp(path.join(os.tmpdir(), `algo-vis-${spec.id}-`));
      try {
        const sourcePath: string = path.join(tmpDir, spec.fileName);
        await fs.writeFile(sourcePath, request.code, 'utf-8');

        let totalDuration = 0;

        if (spec.compileCommand !== null) {
          const comp = spec.compileCommand(sourcePath, tmpDir);
          if (comp !== null) {
            const compRes = await runProcess(comp.cmd, comp.args, {
              cwd: tmpDir,
              timeoutMs: 10000,
            });
            if (!compRes.ok) return compRes;
            totalDuration += compRes.value.durationMs;
            if (compRes.value.exitCode !== 0) {
              return err(
                makeError(
                  'SYNTAX_ERROR',
                  `${spec.label} compilation failed.`,
                  compRes.value.stderr.trim() || compRes.value.stdout.trim(),
                ),
              );
            }
          }
        }

        const runSpec = spec.runCommand(sourcePath, tmpDir);
        const runRes = await runProcess(runSpec.cmd, runSpec.args, {
          cwd: tmpDir,
          timeoutMs: 5000,
        });
        if (!runRes.ok) return runRes;
        totalDuration += runRes.value.durationMs;

        if (runRes.value.exitCode !== 0) {
          return err(
            makeError(
              'RUNTIME_ERROR',
              `${spec.label} exited with code ${runRes.value.exitCode}.`,
              runRes.value.stderr.trim(),
            ),
          );
        }

        const rawInputsObj: Record<string, unknown> =
          inputs.kind === 'named'
            ? { ...inputs.args }
            : Object.fromEntries(inputs.args.map((v, i) => [`arg${i}`, v]));

        const formattedInputs: Record<string, string> = {};
        for (const [k, v] of Object.entries(rawInputsObj)) {
          formattedInputs[k] = JSON.stringify(v);
        }

        const stdoutLines: string[] = runRes.value.stdout
          .split('\n')
          .map((l) => l.trimEnd())
          .filter((l) => l.length > 0);

        const steps: TraceStep[] = [
          {
            stepIndex: 0,
            line: 1,
            event: 'call',
            functionName: 'main',
            locals: formattedInputs,
            structures: inferVisualStructures(rawInputsObj, request.structureHint),
            stdout: '',
            note: `Start ${spec.label} execution with test case inputs`,
          },
          ...stdoutLines.map((lineText, idx): TraceStep => ({
            stepIndex: idx + 1,
            line: idx + 1,
            event: 'line',
            functionName: 'main',
            locals: formattedInputs,
            structures: inferVisualStructures(rawInputsObj, request.structureHint),
            stdout: lineText,
            note: `stdout: ${lineText}`,
          })),
        ];

        const lastOutput: string = stdoutLines[stdoutLines.length - 1] ?? 'completed';

        return ok({
          language: spec.id,
          entryPoint: 'main',
          steps,
          returnValue: lastOutput,
          stdout: runRes.value.stdout,
          durationMs: totalDuration,
          truncated: false,
        });
      } finally {
        await fs.rm(tmpDir, { recursive: true, force: true }).catch(() => undefined);
      }
    },
  }));
}
