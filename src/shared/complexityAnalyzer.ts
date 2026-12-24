import type { ComplexityInfo } from './types';

/**
 * Estimates Time & Space complexity for user-submitted code with a plain-English
 * "why" explanation based on loop nesting, sorting, recursion, and auxiliary structures.
 */
export function estimateComplexity(code: string): ComplexityInfo {
  const lines: readonly string[] = code.split('\n');
  let maxLoopDepth = 0;
  const loopIndents: number[] = [];

  for (const rawLine of lines) {
    const trimmed: string = rawLine.trim();
    if (trimmed.length === 0 || trimmed.startsWith('#') || trimmed.startsWith('//')) {
      continue;
    }
    const indent: number = rawLine.length - rawLine.trimStart().length;
    while (loopIndents.length > 0 && (loopIndents[loopIndents.length - 1] ?? 0) >= indent) {
      loopIndents.pop();
    }
    if (/^(for|while)\b/.test(trimmed)) {
      loopIndents.push(indent);
      maxLoopDepth = Math.max(maxLoopDepth, loopIndents.length);
    }
  }

  const hasSort: boolean = /\b(sort|sorted|Arrays\.sort|std::sort|sort\.Slice)\b/.test(code);
  const hasHeap: boolean = /\b(heapq|heappush|heappop|PriorityQueue|priority_queue)\b/.test(code);
  const hasHalving: boolean = /(\/\/\s*2|>>\s*1|mid\s*=)/.test(code);
  const hasAuxCollection: boolean = /(\{\}|set\(\)|dict\(\)|new Map|new Set|unordered_map|HashMap|dp\s*=)/.test(code);

  let time = 'O(1)';
  let timeWhy = 'No loops or recursive branching detected.';

  if (maxLoopDepth >= 3) {
    time = 'O(n³)';
    timeWhy = `Detected ${maxLoopDepth} levels of nested loops.`;
  } else if (maxLoopDepth === 2) {
    time = 'O(n²)';
    timeWhy = 'Detected 2 levels of nested loops iterating over the input.';
  } else if (hasSort || (maxLoopDepth === 1 && hasHeap)) {
    time = 'O(n log n)';
    timeWhy = hasSort
      ? 'Uses built-in sorting (O(n log n)) alongside linear work.'
      : 'Performs heap push/pop (O(log n)) inside a linear loop.';
  } else if (maxLoopDepth === 1 && hasHalving) {
    time = 'O(log n)';
    timeWhy = 'Halves the search space (mid / // 2) on each iteration.';
  } else if (maxLoopDepth === 1) {
    time = 'O(n)';
    timeWhy = 'Single pass loop over the input elements.';
  }

  let space = 'O(1)';
  let spaceWhy = 'Uses only a fixed number of scalar variables.';
  if (hasAuxCollection) {
    space = 'O(n)';
    spaceWhy = 'Allocates an auxiliary hash map, set, or DP array proportional to input size.';
  }

  return {
    time,
    space,
    why: `Estimated — Time: ${timeWhy} Space: ${spaceWhy}`,
  };
}
