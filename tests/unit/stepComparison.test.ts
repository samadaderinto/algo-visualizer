import { getPresetOperations } from '@shared/presetOperations';
import { expect, it } from 'vitest';
import { BUILTIN_PRESETS } from '@shared/presets';
import { comparePresetStep } from '@shared/stepComparison';

it.each([
  ['preset-two-sum', 2, 'Seen map', '{}', '{"2":0}'],
  ['preset-bfs', 1, 'Queue', '["0"]', '["1","2"]'],
  ['preset-sliding-window', 3, 'Window values', '[2,1,5]', '[1,5,1]'],
])('compares adjacent stages for %s', (id: string, index: number, label: string, before: string, after: string): void => {
  const preset = BUILTIN_PRESETS.find((item): boolean => item.id === id)!;
  expect(comparePresetStep(id, preset.trace.steps[index - 1], preset.trace.steps[index]!))
    .toContainEqual({ label, before, after });
});

it('maps each timeline operation to a valid trace step', (): void => {
  for (const preset of BUILTIN_PRESETS) {
    for (const step of preset.trace.steps) {
      const rows = comparePresetStep(preset.id, preset.trace.steps[step.stepIndex - 1], step);
      expect(rows.length, preset.id).toBeGreaterThan(0);
    }
    expect(getPresetOperations(preset).map((operation): number => operation.stepIndex))
      .toEqual(preset.trace.steps.map((step): number => step.stepIndex));
  }
});
