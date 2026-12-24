import type { TraceStep } from './types';

interface ComparisonField {
  readonly key: string;
  readonly label: string;
}

export interface StepComparisonRow {
  readonly label: string;
  readonly before: string | undefined;
  readonly after: string | undefined;
}

const fieldsByPreset: Readonly<Record<string, readonly ComparisonField[]>> = {
  'preset-two-sum': [
    { key: 'i', label: 'Array index' }, { key: 'x', label: 'Current number' },
    { key: 'diff', label: 'Complement' }, { key: 'seen', label: 'Seen map' },
    { key: 'result', label: 'Returned indices' },
  ],
  'preset-bfs': [
    { key: 'current', label: 'Current node' }, { key: 'queue', label: 'Queue' },
    { key: 'visited', label: 'Visited nodes' },
  ],
  'preset-sliding-window': [
    { key: 'left', label: 'Left boundary' }, { key: 'right', label: 'Right boundary' },
    { key: 'window', label: 'Window values' }, { key: 'sum', label: 'Window sum' },
    { key: 'best', label: 'Best sum' },
  ],
};

export function comparePresetStep(
  presetId: string, previous: TraceStep | undefined, current: TraceStep,
): readonly StepComparisonRow[] | undefined {
  return fieldsByPreset[presetId]?.flatMap(({ key, label }: ComparisonField): StepComparisonRow[] => {
    const before: string | undefined = previous?.locals[key];
    const after: string | undefined = current.locals[key];
    return before === after ? [] : [{ label, before, after }];
  });
}
