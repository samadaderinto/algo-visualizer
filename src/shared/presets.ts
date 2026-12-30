import { geometryPreset } from './geometryPresets';
import { makeSlidingWindowPreset } from './slidingWindowPreset';
import { EXTRA_PRESETS } from './extraPresets';
import type {
  AlgorithmPreset,
  ExecutionTrace,
  TraceStep,
  VisualEdge,
  VisualNode,
} from './types';

function makeGraphPreset(
  mode: 'bfs' | 'dfs',
): ExecutionTrace {
  const baseNodes: readonly string[] = ['0', '1', '2', '3', '4', '5'];
  const baseEdges: readonly [string, string][] = [
    ['0', '1'],
    ['0', '2'],
    ['1', '3'],
    ['1', '4'],
    ['2', '5'],
    ['4', '5'],
  ];

  const order: readonly string[] =
    mode === 'bfs' ? ['0', '1', '2', '3', '4', '5'] : ['0', '1', '3', '4', '5', '2'];

  const frontierByStep: readonly (readonly string[])[] =
    mode === 'bfs'
      ? [['0'], ['1', '2'], ['2', '3', '4'], ['3', '4', '5'], ['4', '5'], ['5'], []]
      : [['0'], ['1', '2'], ['3', '4', '2'], ['4', '2'], ['5', '2'], ['2'], []];

  const steps: TraceStep[] = [];
  const visited = new Set<string>();

  for (let i = 0; i <= order.length; i += 1) {
    const current: string | null = i < order.length ? (order[i] ?? null) : null;
    const frontier = new Set<string>(frontierByStep[i] ?? []);

    const nodes: VisualNode[] = baseNodes.map((id) => {
      if (id === current) {
        return { id, label: id, state: 'active' };
      }
      if (visited.has(id)) {
        return { id, label: id, state: 'visited' };
      }
      if (frontier.has(id)) {
        return { id, label: id, state: 'frontier' };
      }
      return { id, label: id, state: 'default' };
    });

    const edges: VisualEdge[] = baseEdges.map(([from, to]) => ({
      from,
      to,
      directed: false,
      state:
        from === current || to === current
          ? 'active'
          : visited.has(from) && visited.has(to)
            ? 'visited'
            : 'default',
    }));

    steps.push({
      stepIndex: i,
      line: i + 1,
      event: 'preset',
      functionName: mode === 'bfs' ? 'bfs_traverse' : 'dfs_traverse',
      locals: {
        current: current ?? 'done',
        [mode === 'bfs' ? 'queue' : 'stack']: JSON.stringify(frontierByStep[i] ?? []),
        visited: JSON.stringify([...visited]),
      },
      structures: [
        {
          kind: 'graph',
          name: 'Graph',
          nodes,
          edges,
        },
        {
          kind: 'array',
          name: mode === 'bfs' ? 'Queue' : 'Call Stack',
          items: [...(frontierByStep[i] ?? [])],
          pointers: (frontierByStep[i]?.length ?? 0) > 0 ? { head: 0 } : {},
          activeIndices: (frontierByStep[i]?.length ?? 0) > 0 ? [0] : [],
          visitedIndices: [],
        },
      ],
      stdout: current !== null ? `visit(${current})` : 'traversal complete',
      note:
        current !== null
          ? `${mode.toUpperCase()}: visiting node ${current}`
          : `${mode.toUpperCase()} complete: visited ${order.join(' -> ')}`,
    });

    if (current !== null) {
      visited.add(current);
    }
  }

  return {
    language: 'preset',
    entryPoint: mode === 'bfs' ? 'bfs_traverse' : 'dfs_traverse',
    steps,
    returnValue: JSON.stringify(order),
    stdout: order.map((n) => `visit(${n})`).join('\n'),
    durationMs: 1,
    truncated: false,
  };
}

function makeKmpPreset(): ExecutionTrace {
  const text: readonly string[] = ['a', 'b', 'a', 'b', 'c', 'a', 'b', 'a', 'b'];
  const pattern: readonly string[] = ['a', 'b', 'a', 'b'];
  const lps: readonly number[] = [0, 0, 1, 2];

  const snapshots: readonly {
    readonly i: number;
    readonly j: number;
    readonly note: string;
    readonly foundAt?: number;
  }[] = [
    { i: 0, j: 0, note: 'Start matching text[0] vs pattern[0]' },
    { i: 1, j: 1, note: 'Matched "a", advance i=1, j=1' },
    { i: 2, j: 2, note: 'Matched "ab", advance i=2, j=2' },
    { i: 3, j: 3, note: 'Matched "aba", advance i=3, j=3' },
    { i: 4, j: 3, note: 'Full match at index 0! Fallback j = lps[3] = 2', foundAt: 0 },
    { i: 4, j: 2, note: 'Mismatch text[4]="c" vs pattern[2]="a", fallback j = lps[1] = 0' },
    { i: 5, j: 0, note: 'Advance i=5, align pattern[0] with text[5]' },
    { i: 8, j: 3, note: 'Matched "abab" again at index 5!', foundAt: 5 },
  ];

  const steps: TraceStep[] = snapshots.map((snap, idx): TraceStep => ({
    stepIndex: idx,
    line: idx + 1,
    event: 'preset',
    functionName: 'kmp_search',
    locals: {
      i: String(snap.i),
      j: String(snap.j),
      matchIndex: snap.foundAt !== undefined ? String(snap.foundAt) : 'none',
    },
    structures: [
      {
        kind: 'array',
        name: 'Text',
        items: text,
        pointers: { i: snap.i },
        activeIndices: [snap.i],
        visitedIndices:
          snap.foundAt !== undefined
            ? [snap.foundAt, snap.foundAt + 1, snap.foundAt + 2, snap.foundAt + 3]
            : [],
      },
      {
        kind: 'array',
        name: 'Pattern',
        items: pattern,
        pointers: { j: snap.j },
        activeIndices: [snap.j],
        visitedIndices: [],
      },
      {
        kind: 'array',
        name: 'LPS Table',
        items: lps,
        pointers: { j: snap.j },
        activeIndices: [snap.j],
        visitedIndices: [],
      },
    ],
    stdout: snap.foundAt !== undefined ? `match @ ${snap.foundAt}` : '',
    note: snap.note,
  }));

  return {
    language: 'preset',
    entryPoint: 'kmp_search',
    steps,
    returnValue: '[0, 5]',
    stdout: 'match @ 0\nmatch @ 5',
    durationMs: 1,
    truncated: false,
  };
}

function makeLisPreset(): ExecutionTrace {
  const nums: readonly number[] = [10, 9, 2, 5, 3, 7, 101, 18];
  const dpHistory: readonly (readonly number[])[] = [
    [1, 1, 1, 1, 1, 1, 1, 1],
    [1, 1, 1, 1, 1, 1, 1, 1],
    [1, 1, 1, 1, 1, 1, 1, 1],
    [1, 1, 1, 2, 1, 1, 1, 1],
    [1, 1, 1, 2, 2, 1, 1, 1],
    [1, 1, 1, 2, 2, 3, 1, 1],
    [1, 1, 1, 2, 2, 3, 4, 1],
    [1, 1, 1, 2, 2, 3, 4, 4],
  ];

  const steps: TraceStep[] = nums.map((val, i) => ({
    stepIndex: i,
    line: i + 1,
    event: 'preset',
    functionName: 'length_of_lis',
    locals: {
      i: String(i),
      'nums[i]': String(val),
      'dp[i]': String(dpHistory[i]?.[i] ?? 1),
      best: String(Math.max(...(dpHistory[i] ?? [1]))),
    },
    structures: [
      {
        kind: 'array',
        name: 'nums',
        items: nums,
        pointers: { i },
        activeIndices: [i],
        visitedIndices: Array.from({ length: i }, (_, idx) => idx),
      },
      {
        kind: 'array',
        name: 'dp (LIS ending at i)',
        items: dpHistory[i] ?? [],
        pointers: { i },
        activeIndices: [i],
        visitedIndices: Array.from({ length: i }, (_, idx) => idx),
      },
    ],
    stdout: `i=${i}, dp[i]=${dpHistory[i]?.[i] ?? 1}`,
    note: `Evaluate nums[${i}] = ${val}; longest subsequence ending here has length ${dpHistory[i]?.[i] ?? 1}`,
  }));

  return {
    language: 'preset',
    entryPoint: 'length_of_lis',
    steps,
    returnValue: '4',
    stdout: 'LIS length = 4',
    durationMs: 1,
    truncated: false,
  };
}

function makeHeapPreset(): ExecutionTrace {
  const states: readonly {
    readonly items: readonly number[];
    readonly active: readonly number[];
    readonly note: string;
  }[] = [
    { items: [14], active: [0], note: 'Push 14 into min-heap' },
    { items: [9, 14], active: [0, 1], note: 'Push 9 -> sift up past 14' },
    { items: [9, 14, 11], active: [2], note: 'Push 11 -> satisfies heap property' },
    { items: [4, 9, 11, 14], active: [0, 1, 3], note: 'Push 4 -> sift up to root' },
    { items: [4, 7, 11, 14, 9], active: [1, 4], note: 'Push 7 -> sift up to index 1' },
    { items: [7, 9, 11, 14], active: [0, 1], note: 'Pop min (4) -> move 9 to root & sift down' },
  ];

  const steps: TraceStep[] = states.map((s, idx) => ({
    stepIndex: idx,
    line: idx + 1,
    event: 'preset',
    functionName: 'min_heap_ops',
    locals: {
      heapSize: String(s.items.length),
      min: String(s.items[0] ?? 'empty'),
    },
    structures: [
      {
        kind: 'heap',
        name: 'Min-Heap',
        items: s.items,
        activeIndices: s.active,
      },
    ],
    stdout: `heap=${JSON.stringify(s.items)}`,
    note: s.note,
  }));

  return {
    language: 'preset',
    entryPoint: 'min_heap_ops',
    steps,
    returnValue: '[7, 9, 11, 14]',
    stdout: 'min-heap ready',
    durationMs: 1,
    truncated: false,
  };
}

export const BUILTIN_PRESETS: readonly AlgorithmPreset[] = [
  ...EXTRA_PRESETS,
  makeSlidingWindowPreset(),
  geometryPreset('closest'),
  geometryPreset('hull'),
  {
    id: 'preset-bfs',
    title: 'Breadth-First Search (BFS)',
    category: 'graph',
    summary: 'Level-order graph traversal using a FIFO queue.',
    complexity: {
      time: 'O(V + E)',
      space: 'O(V)',
      why: 'Visits each vertex V and inspects each edge E at most once; the queue and visited set store up to V vertices.',
    },
    defaultInput: 'graph = {0:[1,2], 1:[3,4], 2:[5], 4:[5]}, start = 0',
    codeSnippet: `from collections import deque

def bfs_traverse(graph, start):
    visited = set([start])
    q = deque([start])
    order = []
    while q:
        node = q.popleft()
        order.append(node)
        for nxt in graph.get(node, []):
            if nxt not in visited:
                visited.add(nxt)
                q.append(nxt)
    return order`,
    trace: makeGraphPreset('bfs'),
  },
  {
    id: 'preset-dfs',
    title: 'Depth-First Search (DFS)',
    category: 'graph',
    summary: 'Recursive depth-first graph traversal with backtracking.',
    complexity: {
      time: 'O(V + E)',
      space: 'O(V)',
      why: 'Explores each vertex V and edge E once; recursion stack and visited set grow up to V in the worst case.',
    },
    defaultInput: 'graph = {0:[1,2], 1:[3,4], 2:[5], 4:[5]}, start = 0',
    codeSnippet: `def dfs_traverse(graph, start):
    visited = set()
    order = []
    def dfs(u):
        visited.add(u)
        order.append(u)
        for v in graph.get(u, []):
            if v not in visited:
                dfs(v)
    dfs(start)
    return order`,
    trace: makeGraphPreset('dfs'),
  },
  {
    id: 'preset-kmp',
    title: 'Knuth-Morris-Pratt (KMP)',
    category: 'string',
    summary: 'Linear-time substring search using the prefix LPS table.',
    complexity: {
      time: 'O(n + m)',
      space: 'O(m)',
      why: 'Builds the LPS array in O(m) and scans text of length n without backtracking; LPS table uses O(m) space.',
    },
    defaultInput: 'text = "ababcabab", pattern = "abab"',
    codeSnippet: `def kmp_search(text, pattern):
    lps = [0] * len(pattern)
    j = 0
    for i in range(1, len(pattern)):
        while j > 0 and pattern[i] != pattern[j]:
            j = lps[j - 1]
        if pattern[i] == pattern[j]:
            j += 1
            lps[i] = j
    return lps`,
    trace: makeKmpPreset(),
  },
  {
    id: 'preset-lis',
    title: 'Longest Increasing Subsequence (LIS)',
    category: 'dp',
    summary: 'Classic O(n^2) dynamic programming state transition.',
    complexity: {
      time: 'O(n²)',
      space: 'O(n)',
      why: 'For each index i, scans all previous indices j < i (n(n-1)/2 pairs); the dp array stores n lengths.',
    },
    defaultInput: 'nums = [10, 9, 2, 5, 3, 7, 101, 18]',
    codeSnippet: `def length_of_lis(nums):
    dp = [1] * len(nums)
    for i in range(len(nums)):
        for j in range(i):
            if nums[j] < nums[i]:
                dp[i] = max(dp[i], dp[j] + 1)
    return max(dp)`,
    trace: makeLisPreset(),
  },
  {
    id: 'preset-heap',
    title: 'Min-Heap (Push & Sift)',
    category: 'heap',
    summary: 'Binary min-heap insertions and root extraction.',
    complexity: {
      time: 'O(n log n)',
      space: 'O(n)',
      why: 'Each push/pop sifts along the tree height O(log n), repeated for n elements; heap array stores n items.',
    },
    defaultInput: 'ops = [push(14), push(9), push(11), push(4), push(7), pop()]',
    codeSnippet: `import heapq

def min_heap_ops(nums):
    h = []
    for x in nums:
        heapq.heappush(h, x)
    heapq.heappop(h)
    return h`,
    trace: makeHeapPreset(),
  },
];
