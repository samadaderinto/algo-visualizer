import { expect, it } from 'vitest';
import { adjacentOperation, structureChanges } from '@shared/traceOperations';
import type { TraceStep, VisualStructure } from '@shared/types';

it('seeks past unchanged lines and reports the old and new pointer target', (): void => {
  const array: VisualStructure = { kind: 'array', name: 'a', items: [5, 9], pointers: { left: 0 }, activeIndices: [], visitedIndices: [] };
  const first: TraceStep = { event: 'line', line: 1, functionName: 'solve', stepIndex: 0, locals: {}, structures: [array], stdout: '', note: '' };
  const moved: VisualStructure = { ...array, pointers: { left: 1 } };
  const steps: TraceStep[] = [first, { ...first, line: 2 }, { ...first, structures: [moved] }, { ...first, event: 'return' }];
  expect(structureChanges(first, moved)).toEqual(['pointer left: index 0 (5) → index 1 (9)']);
  expect(adjacentOperation(steps, 0, 1)).toBe(2);
  expect(adjacentOperation(steps, 2, -1)).toBe(0);
  const scalar: TraceStep[] = [first, { ...first, locals: { total: '0' } }, { ...first, locals: { total: '5' } }, first];
  expect(adjacentOperation(scalar, 0, 1)).toBe(1);
  expect(adjacentOperation(scalar, 1, 1)).toBe(2);
  expect(adjacentOperation(scalar, 3, -1)).toBe(2);
});
