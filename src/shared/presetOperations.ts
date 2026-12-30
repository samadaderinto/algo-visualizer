import type { AlgorithmPreset } from './types';

export interface PresetOperation {
  readonly stepIndex: number;
  readonly label: string;
}

const labelsByPreset: Readonly<Record<string, readonly string[]>> = {
  'preset-jump-game': ['Start at 0', 'Extend reach to 2', 'Extend reach to 4', 'Return true'],
  'preset-bubble-sort': [
    'Start pass 1', 'Compare 5 and 1', 'Swap 5 and 1', 'Compare 5 and 4', 'Swap 5 and 4',
    'Compare 5 and 2', 'Swap 5 and 2', 'Keep 5 before 8', 'Compare 4 and 2', 'Swap 4 and 2', 'Return sorted array',
  ],
  'preset-quick-sort': ['Choose pivot 5', 'Skip 8', 'Move 3 left', 'Skip 7', 'Move 1 left', 'Place pivot at 2'],
  'preset-binary-search': [
    'Search indices 0–8', 'Compare 16 with 23', 'Discard lower half', 'Compare 38 with 23',
    'Discard upper half', 'Check index 5', 'Return index 5',
  ],
  'preset-dijkstra': ['Start at A', 'Relax edges from A', 'Process B', 'Process C', 'Finalize D'],
  'preset-stack': ['Push (', 'Push [', 'Pop [', 'Pop (', 'Check empty stack'],
  'preset-queue': ['Queue four tasks', 'Process T1', 'Process T2', 'Process T3', 'Process T4'],
  'preset-trie': ['Start at root', 'Insert c', 'Complete cat', 'Branch to car'],
  'preset-bst': ['Start at 8', 'Go left to 3', 'Go right to 6', 'Return matching node'],
  'preset-linked-list': ['Start at head', 'Detach node 1', 'Point 2 to 1', 'Return reversed list'],
  'preset-bitmask': ['Empty subset', 'Mask 001', 'Mask 011', 'Mask 101', 'Mask 111'],
  'preset-dfs': ['Visit 0', 'Visit 1', 'Visit 3', 'Visit 4', 'Visit 5', 'Visit 2', 'Finish traversal'],
  'preset-kmp': ['Align at 0', 'Match a', 'Match ab', 'Match aba', 'Record match at 0', 'Handle mismatch', 'Align at 5', 'Record match at 5'],
  'preset-lis': ['Evaluate 10', 'Evaluate 9', 'Evaluate 2', 'Evaluate 5', 'Evaluate 3', 'Evaluate 7', 'Evaluate 101', 'Evaluate 18'],
  'preset-heap': ['Push 14', 'Push 9', 'Push 11', 'Push 4', 'Push 7', 'Pop minimum 4'],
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
  if (preset.category === 'geometry') {
    return preset.trace.steps.map(({ stepIndex, note }): PresetOperation => ({ stepIndex, label: note }));
  }
  return labelsByPreset[preset.id]?.slice(0, preset.trace.steps.length).map(
    (label: string, stepIndex: number): PresetOperation => ({ label, stepIndex }),
  ) ?? [];
}
