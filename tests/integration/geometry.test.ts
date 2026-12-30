import { expect, it } from 'vitest';
import { executeDryRun } from '@main/runners/registry';
import { geometryFrame } from '@shared/geometry';
import { geometryPreset } from '@shared/geometryPresets';

it.each(['closest','hull'] as const)('matches the geometry trace with Python for %s', async (kind: 'closest' | 'hull'): Promise<void> => {
  const preset = geometryPreset(kind);
  const result = await executeDryRun({language:'python',code:preset.codeSnippet,testCaseInput:preset.defaultInput,constraints:'',structureHint:'geometry'});
  if (!result.ok) throw new Error(result.error.message);
  expect(JSON.parse(result.value.returnValue)).toEqual(JSON.parse(preset.trace.returnValue));
  const frames = result.value.steps.map(geometryFrame);
  expect(frames.some(frame => frame.sets.get('points')?.length === 8)).toBe(true);
  expect(frames.some(frame => frame.active !== undefined)).toBe(true);
});
