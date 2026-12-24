import { describe, expect, it } from 'vitest';
import { sourceLineForStep } from '@shared/traceSource';
import type { TraceStep } from '@shared/types';

const step: TraceStep = {
  stepIndex: 1, line: 5, event: 'line', functionName: 'solve',
  locals: {}, structures: [], stdout: '', note: '',
};

describe('Source lines', (): void => {
  it('uses actual traced lines and filters synthetic call markers and output rows', (): void => {
    expect(sourceLineForStep('python', step)).toBe(5);
    expect(sourceLineForStep('typescript', step)).toBe(5);
    expect(sourceLineForStep('javascript', { ...step, event: 'return' })).toBeNull();
    expect(sourceLineForStep('cpp', step)).toBeNull();
  });
});
