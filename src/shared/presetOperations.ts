import type { AlgorithmPreset } from './types';

export interface PresetOperation {
  readonly stepIndex: number;
  readonly label: string;
}

const labelsByPreset: Readonly<Record<string, readonly string[]>> = {
  'preset-two-sum': [
    'Initialize seen map', 'Check complement for 2', 'Store 2 → 0',
    'Check complement for 11', 'Store 11 → 1', 'Find match for 7', 'Return indices',
  ],
  'preset-bfs': [
    'Start at node 0', 'Discover and enqueue 1, 2', 'Discover and enqueue 3, 4',
    'Discover and enqueue 5', 'Advance to node 4', 'Advance to node 5', 'Finish traversal',
  ],
  'preset-sliding-window': [
    'Start window', 'Grow window', 'Evaluate first full window',
    'Slide to indices 1–3', 'Slide to indices 2–4', 'Slide to indices 3–5',
  ],
};

export function getPresetOperations(preset: AlgorithmPreset): readonly PresetOperation[] {
  return labelsByPreset[preset.id]?.slice(0, preset.trace.steps.length).map(
    (label: string, stepIndex: number): PresetOperation => ({ label, stepIndex }),
  ) ?? [];
}
