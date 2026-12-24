import { expect, it } from 'vitest';
import { executeDryRun } from '@main/runners/registry';
import { transitionPlayback, type PlaybackState } from '@shared/fsm';

it('can jump to the final recorded step of a real JavaScript run', async (): Promise<void> => {
  const result: Awaited<ReturnType<typeof executeDryRun>> = await executeDryRun({
    language: 'javascript',
    code: 'function square(x) {\n  const y = x * x;\n  return y;\n}',
    testCaseInput: 'x = 7',
    constraints: '',
  });
  if (!result.ok) throw new Error(result.error.message);
  const totalSteps: number = result.value.steps.length;
  expect(totalSteps).toBeGreaterThan(1);
  const start: PlaybackState = transitionPlayback({ kind: 'empty' }, { type: 'LOAD_TRACE', totalSteps });
  const end: PlaybackState = transitionPlayback(start, { type: 'SEEK', stepIndex: totalSteps - 1 });
  expect(end.kind).toBe('completed');
  if (end.kind !== 'completed') throw new Error('Trace did not complete');
  expect(result.value.steps[end.stepIndex]).toEqual(result.value.steps.at(-1));
  expect(result.value.returnValue).toBe('49');
});
