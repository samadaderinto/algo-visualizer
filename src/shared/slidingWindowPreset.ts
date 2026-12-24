import type { AlgorithmPreset, TraceStep } from './types';

export function makeSlidingWindowPreset(): AlgorithmPreset {
  const nums: readonly number[] = [2, 1, 5, 1, 3, 2];
  const k: number = 3;
  const steps: TraceStep[] = [];
  let sum: number = 0;
  let best: number = -Infinity;
  for (let right: number = 0; right < nums.length; right += 1) {
    const incoming: number = nums[right]!;
    const outgoing: number | undefined = nums[right - k];
    const left: number = Math.max(0, right - k + 1);
    sum += incoming - (outgoing ?? 0);
    const improved: boolean = right >= k - 1 && sum > best;
    if (improved) best = sum;
    const note: string = outgoing === undefined ? `Add ${incoming} to the window.` :
      `Move the window right, removing ${outgoing} and adding ${incoming}.`;
    steps.push({
      stepIndex: right, line: right < k - 1 ? 5 : 9, event: 'preset',
      functionName: 'max_window_sum', stdout: '',
      note: note + (improved ? ` The best sum is now ${best}.` : ''),
      locals: {
        left: String(left), right: String(right), sum: String(sum),
        window: JSON.stringify(nums.slice(left, right + 1)),
        ...(Number.isFinite(best) ? { best: String(best) } : {}),
      },
      structures: [{
        kind: 'array', name: 'nums', items: nums, pointers: { left, right },
        activeIndices: Array.from({ length: right - left + 1 }, (_value: unknown, i: number): number => left + i),
        visitedIndices: [],
      }],
    });
  }
  return {
    id: 'preset-sliding-window', title: 'Sliding Window (Maximum Sum)', category: 'array',
    summary: 'Find the largest sum of any three consecutive values.',
    complexity: { time: 'O(n)', space: 'O(1)', why: 'Each slide adds one value and removes at most one.' },
    defaultInput: 'nums = [2, 1, 5, 1, 3, 2], k = 3',
    codeSnippet: `def max_window_sum(nums, k):
    total = 0
    best = None
    for right, value in enumerate(nums):
        total += value
        if right >= k:
            total -= nums[right - k]
        if right >= k - 1:
            best = total if best is None else max(best, total)
    return best`,
    trace: { language: 'preset', entryPoint: 'max_window_sum', steps, returnValue: String(best), stdout: '', durationMs: 1, truncated: false },
  };
}
