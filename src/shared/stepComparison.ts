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
): readonly StepComparisonRow[] {
  const keys: Set<string> = new Set([...Object.keys(previous?.locals ?? {}), ...Object.keys(current.locals)]);
  const fields: readonly ComparisonField[] = fieldsByPreset[presetId] ??
    Array.from(keys, (key: string): ComparisonField => ({ key, label: key }));
  const changes: StepComparisonRow[] = fields.flatMap(({ key, label }: ComparisonField): StepComparisonRow[] => {
    const before: string | undefined = previous?.locals[key];
    const after: string | undefined = current.locals[key];
    return before === after ? [] : [{ label, before, after }];
  });
  if (!changes.length && previous?.note !== current.note) {
    return [{ label: 'Operation', before: previous?.note, after: current.note }];
  }
  return changes;
}
