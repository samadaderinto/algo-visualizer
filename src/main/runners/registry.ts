import { estimateComplexity } from '@shared/complexityAnalyzer';
import { err, makeError, ok, type Result } from '@shared/result';
import { parseTestCaseInput } from '@shared/structureInference';
import type {
  DryRunRequest,
  ExecutionTrace,
  LanguageCapability,
  LanguageId,
} from '@shared/types';
import type { LanguageAdapter } from './base';
import { createCompiledAdapters } from './compiledRunner';
import { createJsTsAdapter } from './jsTsRunner';
import { createPythonAdapter } from './pythonRunner';

const ADAPTERS: readonly LanguageAdapter[] = [
  createPythonAdapter(),
  createJsTsAdapter('javascript'),
  createJsTsAdapter('typescript'),
  ...createCompiledAdapters(),
];

const ADAPTER_MAP: ReadonlyMap<LanguageId, LanguageAdapter> = new Map(
  ADAPTERS.map((adapter) => [adapter.id, adapter]),
);

export async function detectAllCapabilities(): Promise<readonly LanguageCapability[]> {
  return Promise.all(ADAPTERS.map((adapter) => adapter.detect()));
}

export async function executeDryRun(
  request: DryRunRequest,
): Promise<Result<ExecutionTrace>> {
  if (request.code.trim().length === 0) {
    return err(makeError('INVALID_INPUT', 'Solution code cannot be empty.'));
  }

  const adapter: LanguageAdapter | undefined = ADAPTER_MAP.get(request.language);
  if (adapter === undefined) {
    return err(
      makeError('UNSUPPORTED_LANGUAGE', `Unsupported language: ${request.language}`),
    );
  }

  const parsedInputs = parseTestCaseInput(request.testCaseInput);
  if (!parsedInputs.ok) {
    return parsedInputs;
  }

  const result = await adapter.execute(request, parsedInputs.value);
  if (!result.ok) {
    return result;
  }
  return ok({
    ...result.value,
    complexity: result.value.complexity ?? estimateComplexity(request.code),
  });
}
