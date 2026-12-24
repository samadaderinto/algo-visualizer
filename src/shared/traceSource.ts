import type { ExecutionTrace, TraceStep } from './types';

export function sourceLineForStep(language: ExecutionTrace['language'], step: TraceStep): number | null {
  if (step.line < 1) return null;
  if (language === 'python' || language === 'preset') return step.line;
  if ((language === 'javascript' || language === 'typescript') && step.event === 'line') return step.line;
  return null;
}
