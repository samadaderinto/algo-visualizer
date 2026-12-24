import type { AlgorithmPreset, TraceStep } from './types';

function makeBubbleSortPreset(): AlgorithmPreset {
  const codeSnippet = `def bubble_sort(nums):
    n = len(nums)
    for i in range(n):
        for j in range(0, n - i - 1):
            if nums[j] > nums[j + 1]:
                nums[j], nums[j + 1] = nums[j + 1], nums[j]
    return nums`;

  const frames: readonly {
    readonly arr: readonly number[];
    readonly line: number;
    readonly j: number;
    readonly sortedFrom: number;
    readonly swapped: boolean;
    readonly note: string;
  }[] = [
    { arr: [5, 1, 4, 2, 8], line: 1, j: 0, sortedFrom: 5, swapped: false, note: 'Plan: repeatedly bubble the largest unsorted element to the right.' },
    { arr: [5, 1, 4, 2, 8], line: 5, j: 0, sortedFrom: 5, swapped: false, note: 'Compare nums[0]=5 and nums[1]=1. Since 5 > 1, we must swap them.' },
    { arr: [1, 5, 4, 2, 8], line: 6, j: 0, sortedFrom: 5, swapped: true, note: 'Swapped 5 and 1 -> [1, 5, 4, 2, 8].' },
    { arr: [1, 5, 4, 2, 8], line: 5, j: 1, sortedFrom: 5, swapped: false, note: 'Compare nums[1]=5 and nums[2]=4. Since 5 > 4, swap them.' },
    { arr: [1, 4, 5, 2, 8], line: 6, j: 1, sortedFrom: 5, swapped: true, note: 'Swapped 5 and 4 -> [1, 4, 5, 2, 8].' },
    { arr: [1, 4, 5, 2, 8], line: 5, j: 2, sortedFrom: 5, swapped: false, note: 'Compare nums[2]=5 and nums[3]=2. Since 5 > 2, swap them.' },
    { arr: [1, 4, 2, 5, 8], line: 6, j: 2, sortedFrom: 5, swapped: true, note: 'Swapped 5 and 2 -> [1, 4, 2, 5, 8].' },
    { arr: [1, 4, 2, 5, 8], line: 5, j: 3, sortedFrom: 5, swapped: false, note: 'Compare nums[3]=5 and nums[4]=8. Since 5 <= 8, keep order; 8 is now locked at end.' },
    { arr: [1, 4, 2, 5, 8], line: 5, j: 1, sortedFrom: 4, swapped: false, note: 'Pass 2: Compare nums[1]=4 and nums[2]=2. Since 4 > 2, swap them.' },
    { arr: [1, 2, 4, 5, 8], line: 6, j: 1, sortedFrom: 4, swapped: true, note: 'Swapped 4 and 2 -> array is now sorted: [1, 2, 4, 5, 8]!' },
    { arr: [1, 2, 4, 5, 8], line: 7, j: 0, sortedFrom: 0, swapped: false, note: 'Done! Returning sorted array [1, 2, 4, 5, 8].' },
  ];

  const steps: TraceStep[] = frames.map((f, idx): TraceStep => ({
    stepIndex: idx,
    line: f.line,
    event: 'preset',
    functionName: 'bubble_sort',
    locals: {
      j: String(f.j),
      'nums[j]': String(f.arr[f.j] ?? ''),
      'nums[j+1]': String(f.arr[f.j + 1] ?? ''),
      swapped: String(f.swapped),
    },
    structures: [
      {
        kind: 'array',
        name: 'nums',
        items: f.arr,
        pointers: { j: f.j, 'j+1': Math.min(f.arr.length - 1, f.j + 1) },
        activeIndices: [f.j, Math.min(f.arr.length - 1, f.j + 1)],
        visitedIndices: Array.from(
          { length: Math.max(0, f.arr.length - f.sortedFrom) },
          (_, k) => f.sortedFrom + k,
        ),
        connections:
          f.j + 1 < f.arr.length
            ? [
                {
                  fromIndex: f.j,
                  toIndex: f.j + 1,
                  label: f.swapped ? 'swap!' : 'compare',
                },
              ]
            : [],
      },
    ],
    stdout: f.swapped ? `swap(${f.j}, ${f.j + 1})` : '',
    note: f.note,
  }));

  return {
    id: 'preset-bubble-sort',
    title: 'Bubble Sort',
    category: 'sorting',
    summary: 'Repeatedly compares adjacent pairs and swaps out-of-order elements.',
    complexity: {
      time: 'O(n²)',
      space: 'O(1)',
      why: 'Nested loops compare adjacent pairs across up to n passes; sorts in-place with constant extra memory.',
    },
    defaultInput: 'nums = [5, 1, 4, 2, 8]',
    codeSnippet,
    trace: {
      language: 'preset',
      entryPoint: 'bubble_sort',
      steps,
      returnValue: '[1, 2, 4, 5, 8]',
      stdout: '',
      durationMs: 1,
      truncated: false,
    },
  };
}

function makeBinarySearchPreset(): AlgorithmPreset {
  const codeSnippet = `def binary_search(nums, target):
    left, right = 0, len(nums) - 1
    while left <= right:
        mid = (left + right) // 2
        if nums[mid] == target:
            return mid
        elif nums[mid] < target:
            left = mid + 1
        else:
            right = mid - 1
    return -1`;

  const nums: readonly number[] = [2, 5, 8, 12, 16, 23, 38, 56, 72];
  const frames: readonly {
    readonly left: number;
    readonly mid: number;
    readonly right: number;
    readonly line: number;
    readonly note: string;
  }[] = [
    { left: 0, mid: 4, right: 8, line: 2, note: 'Plan: halve the search space each step. Start with left=0, right=8.' },
    { left: 0, mid: 4, right: 8, line: 4, note: 'Check middle: mid=4, nums[4]=16. Compare 16 with target=23.' },
    { left: 0, mid: 4, right: 8, line: 8, note: '16 < 23, so target must be in the right half! Move left = mid + 1 = 5.' },
    { left: 5, mid: 6, right: 8, line: 4, note: 'New window [5..8]. Middle is mid=6, nums[6]=38. Compare 38 with 23.' },
    { left: 5, mid: 6, right: 8, line: 10, note: '38 > 23, so target must be in the left half! Move right = mid - 1 = 5.' },
    { left: 5, mid: 5, right: 5, line: 4, note: 'New window [5..5]. Middle is mid=5, nums[5]=23.' },
    { left: 5, mid: 5, right: 5, line: 6, note: 'Match! nums[5] == 23. Return index 5.' },
  ];

  const steps: TraceStep[] = frames.map((f, idx): TraceStep => ({
    stepIndex: idx,
    line: f.line,
    event: 'preset',
    functionName: 'binary_search',
    locals: {
      left: String(f.left),
      mid: String(f.mid),
      right: String(f.right),
      'nums[mid]': String(nums[f.mid] ?? ''),
      target: '23',
    },
    structures: [
      {
        kind: 'array',
        name: 'nums',
        items: nums,
        pointers: { left: f.left, mid: f.mid, right: f.right },
        activeIndices: [f.mid],
        visitedIndices: nums
          .map((_, i) => i)
          .filter((i) => i < f.left || i > f.right),
        connections:
          f.left !== f.right
            ? [{ fromIndex: f.left, toIndex: f.right, label: 'search window' }]
            : [],
      },
    ],
    stdout: f.line === 6 ? 'found at 5' : '',
    note: f.note,
  }));

  return {
    id: 'preset-binary-search',
    title: 'Binary Search',
    category: 'search',
    summary: 'O(log n) search in a sorted array by halving the [left, right] window.',
    complexity: {
      time: 'O(log n)',
      space: 'O(1)',
      why: 'Each comparison cuts the remaining search window in half; uses only three pointer variables.',
    },
    defaultInput: 'nums = [2, 5, 8, 12, 16, 23, 38, 56, 72], target = 23',
    codeSnippet,
    trace: {
      language: 'preset',
      entryPoint: 'binary_search',
      steps,
      returnValue: '5',
      stdout: 'found at 5',
      durationMs: 1,
      truncated: false,
    },
  };
}

function makeQuickSortPreset(): AlgorithmPreset {
  const codeSnippet = `def quick_sort(nums, lo, hi):
    if lo >= hi:
        return
    pivot = nums[hi]
    i = lo
    for j in range(lo, hi):
        if nums[j] <= pivot:
            nums[i], nums[j] = nums[j], nums[i]
            i += 1
    nums[i], nums[hi] = nums[hi], nums[i]`;

  const frames: readonly {
    readonly arr: readonly number[];
    readonly line: number;
    readonly i: number;
    readonly j: number;
    readonly pivotIdx: number;
    readonly note: string;
  }[] = [
    { arr: [8, 3, 7, 1, 5], line: 4, i: 0, j: 0, pivotIdx: 4, note: 'Plan: partition around pivot=5 so smaller values move left.' },
    { arr: [8, 3, 7, 1, 5], line: 7, i: 0, j: 0, pivotIdx: 4, note: 'j=0: nums[0]=8 > 5, keep i=0.' },
    { arr: [3, 8, 7, 1, 5], line: 8, i: 1, j: 1, pivotIdx: 4, note: 'j=1: nums[1]=3 <= 5, swap nums[0] and nums[1], advance i=1.' },
    { arr: [3, 8, 7, 1, 5], line: 7, i: 1, j: 2, pivotIdx: 4, note: 'j=2: nums[2]=7 > 5, keep i=1.' },
    { arr: [3, 1, 7, 8, 5], line: 8, i: 2, j: 3, pivotIdx: 4, note: 'j=3: nums[3]=1 <= 5, swap nums[1] and nums[3], advance i=2.' },
    { arr: [3, 1, 5, 8, 7], line: 10, i: 2, j: 4, pivotIdx: 2, note: 'Place pivot 5 at index i=2! Left [3,1] <= 5 < Right [8,7].' },
  ];

  const steps: TraceStep[] = frames.map((f, idx): TraceStep => ({
    stepIndex: idx,
    line: f.line,
    event: 'preset',
    functionName: 'quick_sort',
    locals: {
      i: String(f.i),
      j: String(f.j),
      pivot: String(f.arr[f.pivotIdx] ?? ''),
    },
    structures: [
      {
        kind: 'array',
        name: 'nums',
        items: f.arr,
        pointers: { i: f.i, j: f.j, pivot: f.pivotIdx },
        activeIndices: [f.i, f.j, f.pivotIdx],
        visitedIndices: [],
        connections:
          f.i !== f.j
            ? [{ fromIndex: f.i, toIndex: f.j, label: 'partition' }]
            : [],
      },
    ],
    stdout: '',
    note: f.note,
  }));

  return {
    id: 'preset-quick-sort',
    title: 'Quick Sort (Partition)',
    category: 'sorting',
    summary: 'Divide-and-conquer sort partitioning elements around a chosen pivot.',
    complexity: {
      time: 'O(n log n) avg / O(n²) worst',
      space: 'O(log n)',
      why: 'Partitions array in O(n) per level across ~log n recursion levels; recursion stack takes O(log n) space.',
    },
    defaultInput: 'nums = [8, 3, 7, 1, 5]',
    codeSnippet,
    trace: {
      language: 'preset',
      entryPoint: 'quick_sort',
      steps,
      returnValue: '[1, 3, 5, 7, 8]',
      stdout: '',
      durationMs: 1,
      truncated: false,
    },
  };
}

function makeTwoSumPreset(): AlgorithmPreset {
  const codeSnippet = `def two_sum(nums, target):
    seen = {}
    for i, x in enumerate(nums):
        diff = target - x
        if diff in seen:
            return [seen[diff], i]
        seen[x] = i`;

  const nums: readonly number[] = [2, 11, 7, 15];
  const steps: TraceStep[] = [
    {
      stepIndex: 0,
      line: 2,
      event: 'preset',
      functionName: 'two_sum',
      locals: { target: '9', seen: '{}' },
      structures: [
        { kind: 'array', name: 'nums', items: nums, pointers: {}, activeIndices: [], visitedIndices: [] },
        { kind: 'map', name: 'seen (value -> index)', entries: [], activeKeys: [] },
      ],
      stdout: '',
      note: 'Plan: remember each number and its index in `seen` so we can find `target - x` in O(1).',
    },
    {
      stepIndex: 1,
      line: 4,
      event: 'preset',
      functionName: 'two_sum',
      locals: { i: '0', x: '2', diff: '7', seen: '{}' },
      structures: [
        { kind: 'array', name: 'nums', items: nums, pointers: { i: 0 }, activeIndices: [0], visitedIndices: [] },
        { kind: 'map', name: 'seen (value -> index)', entries: [], activeKeys: [] },
      ],
      stdout: '',
      note: 'i=0, x=2: we need diff = 9 - 2 = 7. Is 7 in seen? No.',
    },
    {
      stepIndex: 2,
      line: 7,
      event: 'preset',
      functionName: 'two_sum',
      locals: { i: '0', x: '2', seen: '{"2":0}' },
      changedLocals: ['seen'],
      structures: [
        { kind: 'array', name: 'nums', items: nums, pointers: { i: 0 }, activeIndices: [0], visitedIndices: [0] },
        { kind: 'map', name: 'seen (value -> index)', entries: [['2', '0']], activeKeys: ['2'] },
      ],
      stdout: '',
      note: 'Store seen[2] = 0 so future numbers can pair with it.',
    },
    {
      stepIndex: 3,
      line: 4,
      event: 'preset',
      functionName: 'two_sum',
      locals: { i: '1', x: '11', diff: '-2', seen: '{"2":0}' },
      structures: [
        { kind: 'array', name: 'nums', items: nums, pointers: { i: 1 }, activeIndices: [1], visitedIndices: [0] },
        { kind: 'map', name: 'seen (value -> index)', entries: [['2', '0']], activeKeys: [] },
      ],
      stdout: '',
      note: 'i=1, x=11: we need diff = 9 - 11 = -2. It is absent from seen.',
    },
    {
      stepIndex: 4,
      line: 7,
      event: 'preset',
      functionName: 'two_sum',
      locals: { i: '1', x: '11', diff: '-2', seen: '{"2":0,"11":1}' },
      structures: [
        { kind: 'array', name: 'nums', items: nums, pointers: { i: 1 }, activeIndices: [1], visitedIndices: [0, 1] },
        { kind: 'map', name: 'seen (value -> index)', entries: [['2', '0'], ['11', '1']], activeKeys: ['11'] },
      ],
      stdout: '',
      note: 'Store seen[11] = 1 for future complement lookups.',
    },
    {
      stepIndex: 5,
      line: 5,
      event: 'preset',
      functionName: 'two_sum',
      locals: { i: '2', x: '7', diff: '2', seen: '{"2":0,"11":1}' },
      structures: [
        {
          kind: 'array',
          name: 'nums',
          items: nums,
          pointers: { match: 0, i: 2 },
          activeIndices: [0, 2],
          visitedIndices: [0, 1],
          connections: [{ fromIndex: 0, toIndex: 2, label: '2 + 7 = 9!' }],
        },
        {
          kind: 'map',
          name: 'seen (value -> index)',
          entries: [['2', '0'], ['11', '1']],
          activeKeys: ['2'],
        },
      ],
      stdout: '',
      note: 'i=2, x=7: we need diff = 9 - 7 = 2. Found 2 in seen at index 0!',
    },
    {
      stepIndex: 6,
      line: 6,
      event: 'preset',
      functionName: 'two_sum',
      locals: { i: '2', x: '7', diff: '2', seen: '{"2":0,"11":1}', result: '[0, 2]' },
      changedLocals: ['result'],
      structures: [
        {
          kind: 'array',
          name: 'nums',
          items: nums,
          pointers: { 'ans[0]': 0, 'ans[1]': 2 },
          activeIndices: [0, 2],
          visitedIndices: [0, 1, 2],
          connections: [{ fromIndex: 0, toIndex: 2, label: 'return [0, 2]' }],
        },
      ],
      stdout: '',
      note: 'Done! Return [0, 2] because nums[0] + nums[2] = 2 + 7 = 9.',
    },
  ];

  return {
    id: 'preset-two-sum',
    title: 'Two Sum (Hash Map)',
    category: 'hashing',
    summary: 'Single-pass hash map lookup connecting each number to its complement.',
    complexity: {
      time: 'O(n)',
      space: 'O(n)',
      why: 'Scans the array once with O(1) average hash map lookups; stores up to n seen values in the map.',
    },
    defaultInput: 'nums = [2, 11, 7, 15], target = 9',
    codeSnippet,
    trace: {
      language: 'preset',
      entryPoint: 'two_sum',
      steps,
      returnValue: '[0, 2]',
      stdout: '',
      durationMs: 1,
      truncated: false,
    },
  };
}

function makeDijkstraPreset(): AlgorithmPreset {
  const codeSnippet = `def dijkstra(graph, start):
    dist = {u: inf for u in graph}
    dist[start] = 0
    pq = [(0, start)]
    while pq:
        d, u = heappop(pq)
        for v, w in graph[u]:
            if d + w < dist[v]:
                dist[v] = d + w
                heappush(pq, (dist[v], v))`;

  const nodes = ['A', 'B', 'C', 'D'];
  const edges: readonly [string, string, number][] = [
    ['A', 'B', 1],
    ['A', 'C', 4],
    ['B', 'C', 2],
    ['B', 'D', 5],
    ['C', 'D', 1],
  ];

  const frames: readonly {
    readonly active: string;
    readonly visited: readonly string[];
    readonly dist: Record<string, string>;
    readonly line: number;
    readonly note: string;
  }[] = [
    { active: 'A', visited: [], dist: { A: '0', B: '∞', C: '∞', D: '∞' }, line: 3, note: 'Plan: greedily relax the closest unvisited node. Start at A with dist[A]=0.' },
    { active: 'A', visited: ['A'], dist: { A: '0', B: '1', C: '4', D: '∞' }, line: 9, note: 'From A: update B = 0+1 = 1, and C = 0+4 = 4.' },
    { active: 'B', visited: ['A', 'B'], dist: { A: '0', B: '1', C: '3', D: '6' }, line: 9, note: 'Pop closest node B (dist=1). Shorter path to C found: 1+2=3 < 4! Also D=6.' },
    { active: 'C', visited: ['A', 'B', 'C'], dist: { A: '0', B: '1', C: '3', D: '4' }, line: 9, note: 'Pop closest node C (dist=3). Shorter path to D found: 3+1=4 < 6!' },
    { active: 'D', visited: ['A', 'B', 'C', 'D'], dist: { A: '0', B: '1', C: '3', D: '4' }, line: 6, note: 'Pop D (dist=4). All shortest paths finalized!' },
  ];

  const steps: TraceStep[] = frames.map((f, idx): TraceStep => ({
    stepIndex: idx,
    line: f.line,
    event: 'preset',
    functionName: 'dijkstra',
    locals: f.dist,
    structures: [
      {
        kind: 'graph',
        name: 'Weighted Graph',
        nodes: nodes.map((id) => ({
          id,
          label: `${id}:${f.dist[id] ?? '∞'}`,
          state:
            id === f.active
              ? 'active'
              : f.visited.includes(id)
                ? 'visited'
                : 'default',
        })),
        edges: edges.map(([from, to, weight]) => ({
          from,
          to,
          weight,
          directed: true,
          state: from === f.active ? 'active' : 'default',
        })),
      },
      {
        kind: 'map',
        name: 'Shortest Distances',
        entries: Object.entries(f.dist),
        activeKeys: [f.active],
      },
    ],
    stdout: '',
    note: f.note,
  }));

  return {
    id: 'preset-dijkstra',
    title: "Dijkstra's Shortest Path",
    category: 'graph',
    summary: 'Greedy shortest-path traversal relaxing edges via a min-heap.',
    complexity: {
      time: 'O((V + E) log V)',
      space: 'O(V)',
      why: 'Each vertex and edge relaxation pushes/pops from the min-heap in O(log V); dist map and heap hold O(V) entries.',
    },
    defaultInput: 'start = "A", edges = [(A,B,1), (A,C,4), (B,C,2), (B,D,5), (C,D,1)]',
    codeSnippet,
    trace: {
      language: 'preset',
      entryPoint: 'dijkstra',
      steps,
      returnValue: '{A: 0, B: 1, C: 3, D: 4}',
      stdout: '',
      durationMs: 1,
      truncated: false,
    },
  };
}

function makeStackPreset(): AlgorithmPreset {
  const codeSnippet = `def valid_parentheses(s):
    stack = []
    pairs = {')': '(', ']': '['}
    for ch in s:
        if ch in '([':
            stack.append(ch)
        else:
            if not stack or stack.pop() != pairs[ch]:
                return False
    return len(stack) == 0`;

  const frames: readonly {
    readonly ch: string;
    readonly idx: number;
    readonly stack: readonly string[];
    readonly line: number;
    readonly note: string;
  }[] = [
    { ch: '(', idx: 0, stack: ['('], line: 6, note: 'Plan: LIFO (Last-In, First-Out). Push opening "(" onto the top of the stack.' },
    { ch: '[', idx: 1, stack: ['(', '['], line: 6, note: 'See "[" -> push onto stack. Top of stack is now "[".' },
    { ch: ']', idx: 2, stack: ['('], line: 8, note: 'See "]" -> pop "[" from top of stack. Matches "["!' },
    { ch: ')', idx: 3, stack: [], line: 8, note: 'See ")" -> pop "(" from top of stack. Matches "("!' },
    { ch: 'done', idx: 3, stack: [], line: 10, note: 'Stack is empty at the end -> return True (valid parentheses!).' },
  ];

  const steps: TraceStep[] = frames.map((f, idx): TraceStep => ({
    stepIndex: idx,
    line: f.line,
    event: 'preset',
    functionName: 'valid_parentheses',
    locals: { ch: f.ch, stack: JSON.stringify(f.stack) },
    structures: [
      {
        kind: 'array',
        name: 'Input String',
        items: ['(', '[', ']', ')'],
        pointers: { ch: f.idx },
        activeIndices: [f.idx],
        visitedIndices: Array.from({ length: f.idx }, (_, k) => k),
      },
      {
        kind: 'array',
        name: 'Stack (LIFO)',
        items: f.stack,
        pointers: f.stack.length > 0 ? { top: f.stack.length - 1 } : {},
        activeIndices: f.stack.length > 0 ? [f.stack.length - 1] : [],
        visitedIndices: [],
      },
    ],
    stdout: '',
    note: f.note,
  }));

  return {
    id: 'preset-stack',
    title: 'Stack (LIFO / Valid Parens)',
    category: 'string',
    summary: 'Last-In First-Out stack matching nested brackets in O(n) time.',
    complexity: {
      time: 'O(n)',
      space: 'O(n)',
      why: 'Each character is pushed and popped at most once; stack holds up to n opening brackets.',
    },
    defaultInput: 's = "([])"',
    codeSnippet,
    trace: {
      language: 'preset',
      entryPoint: 'valid_parentheses',
      steps,
      returnValue: 'True',
      stdout: '',
      durationMs: 1,
      truncated: false,
    },
  };
}

function makeQueuePreset(): AlgorithmPreset {
  const codeSnippet = `from collections import deque

def process_queue(tasks):
    q = deque(tasks)
    done = []
    while q:
        curr = q.popleft()
        done.append(curr)
    return done`;

  const frames: readonly {
    readonly queue: readonly string[];
    readonly done: readonly string[];
    readonly curr: string;
    readonly line: number;
    readonly note: string;
  }[] = [
    { queue: ['T1', 'T2', 'T3', 'T4'], done: [], curr: '-', line: 4, note: 'Plan: FIFO (First-In, First-Out). Enqueue all 4 tasks; front is T1.' },
    { queue: ['T2', 'T3', 'T4'], done: ['T1'], curr: 'T1', line: 7, note: 'Dequeue front item "T1" -> process and append to done.' },
    { queue: ['T3', 'T4'], done: ['T1', 'T2'], curr: 'T2', line: 7, note: 'Dequeue front item "T2" -> process and append to done.' },
    { queue: ['T4'], done: ['T1', 'T2', 'T3'], curr: 'T3', line: 7, note: 'Dequeue front item "T3" -> process and append to done.' },
    { queue: [], done: ['T1', 'T2', 'T3', 'T4'], curr: 'T4', line: 9, note: 'Dequeue last item "T4". Queue is empty -> return ["T1", "T2", "T3", "T4"].' },
  ];

  const steps: TraceStep[] = frames.map((f, idx): TraceStep => ({
    stepIndex: idx,
    line: f.line,
    event: 'preset',
    functionName: 'process_queue',
    locals: { curr: f.curr, queue: JSON.stringify(f.queue), done: JSON.stringify(f.done) },
    structures: [
      {
        kind: 'array',
        name: 'Queue (FIFO)',
        items: f.queue,
        pointers:
          f.queue.length > 0
            ? { front: 0, back: f.queue.length - 1 }
            : {},
        activeIndices: f.queue.length > 0 ? [0] : [],
        visitedIndices: [],
      },
      {
        kind: 'array',
        name: 'Processed',
        items: f.done,
        pointers: {},
        activeIndices: f.done.length > 0 ? [f.done.length - 1] : [],
        visitedIndices: f.done.map((_, i) => i),
      },
    ],
    stdout: '',
    note: f.note,
  }));

  return {
    id: 'preset-queue',
    title: 'Queue (FIFO)',
    category: 'graph',
    summary: 'First-In First-Out queue processing elements in arrival order.',
    complexity: {
      time: 'O(n)',
      space: 'O(n)',
      why: 'Each of the n items is enqueued and dequeued in O(1) time via deque; queue stores up to n items.',
    },
    defaultInput: 'tasks = ["T1", "T2", "T3", "T4"]',
    codeSnippet,
    trace: {
      language: 'preset',
      entryPoint: 'process_queue',
      steps,
      returnValue: '["T1", "T2", "T3", "T4"]',
      stdout: '',
      durationMs: 1,
      truncated: false,
    },
  };
}

function makeTriePreset(): AlgorithmPreset {
  const codeSnippet = `class Trie:
    def insert(self, word):
        node = self.root
        for ch in word:
            if ch not in node.children:
                node.children[ch] = TrieNode()
            node = node.children[ch]
        node.is_end = True`;

  const steps: TraceStep[] = [
    {
      stepIndex: 0,
      line: 3,
      event: 'preset',
      functionName: 'Trie.insert',
      locals: { word: '"cat"', ch: '-' },
      structures: [
        {
          kind: 'tree',
          name: 'Prefix Tree (Trie)',
          nodes: [{ id: 'root', label: 'root', state: 'active' }],
          edges: [],
        },
      ],
      stdout: '',
      note: 'Plan: store words character-by-character so shared prefixes reuse the same tree path. Start at root.',
    },
    {
      stepIndex: 1,
      line: 6,
      event: 'preset',
      functionName: 'Trie.insert',
      locals: { word: '"cat"', ch: 'c' },
      structures: [
        {
          kind: 'tree',
          name: 'Prefix Tree (Trie)',
          nodes: [
            { id: 'root', label: 'root', state: 'visited' },
            { id: 'c', label: 'c', state: 'active' },
          ],
          edges: [{ from: 'root', to: 'c', directed: true, state: 'active' }],
        },
      ],
      stdout: '',
      note: 'Insert "cat": create child "c" under root.',
    },
    {
      stepIndex: 2,
      line: 8,
      event: 'preset',
      functionName: 'Trie.insert',
      locals: { word: '"cat"', ch: 't', is_end: 'True' },
      structures: [
        {
          kind: 'tree',
          name: 'Prefix Tree (Trie)',
          nodes: [
            { id: 'root', label: 'root', state: 'visited' },
            { id: 'c', label: 'c', state: 'visited' },
            { id: 'ca', label: 'a', state: 'visited' },
            { id: 'cat', label: 't*', state: 'active' },
          ],
          edges: [
            { from: 'root', to: 'c', directed: true, state: 'visited' },
            { from: 'c', to: 'ca', directed: true, state: 'visited' },
            { from: 'ca', to: 'cat', directed: true, state: 'active' },
          ],
        },
      ],
      stdout: '',
      note: 'Finished "cat" -> mark node "t*" as end-of-word.',
    },
    {
      stepIndex: 3,
      line: 8,
      event: 'preset',
      functionName: 'Trie.insert',
      locals: { word: '"car"', ch: 'r', is_end: 'True' },
      structures: [
        {
          kind: 'tree',
          name: 'Prefix Tree (Trie)',
          nodes: [
            { id: 'root', label: 'root', state: 'visited' },
            { id: 'c', label: 'c', state: 'visited' },
            { id: 'ca', label: 'a', state: 'visited' },
            { id: 'cat', label: 't*', state: 'visited' },
            { id: 'car', label: 'r*', state: 'active' },
          ],
          edges: [
            { from: 'root', to: 'c', directed: true, state: 'visited' },
            { from: 'c', to: 'ca', directed: true, state: 'visited' },
            { from: 'ca', to: 'cat', directed: true, state: 'default' },
            { from: 'ca', to: 'car', directed: true, state: 'active' },
          ],
        },
      ],
      stdout: '',
      note: 'Insert "car": reuse shared prefix "c -> a", then branch to "r*"!',
    },
  ];

  return {
    id: 'preset-trie',
    title: 'Prefix Tree (Trie)',
    category: 'string',
    summary: 'Character-by-character tree sharing common prefixes across words.',
    complexity: {
      time: 'O(L)',
      space: 'O(total chars)',
      why: 'Insert/search walks L characters of the word; shared prefixes reuse existing nodes.',
    },
    defaultInput: 'words = ["cat", "car"]',
    codeSnippet,
    trace: {
      language: 'preset',
      entryPoint: 'Trie.insert',
      steps,
      returnValue: 'inserted ["cat", "car"]',
      stdout: '',
      durationMs: 1,
      truncated: false,
    },
  };
}

function makeBstPreset(): AlgorithmPreset {
  const codeSnippet = `def search_bst(root, val):
    curr = root
    while curr:
        if curr.val == val:
            return curr
        elif val < curr.val:
            curr = curr.left
        else:
            curr = curr.right
    return None`;

  const baseNodes = [
    { id: '8', label: '8' },
    { id: '3', label: '3' },
    { id: '10', label: '10' },
    { id: '1', label: '1' },
    { id: '6', label: '6' },
    { id: '14', label: '14' },
  ];
  const baseEdges: readonly [string, string][] = [
    ['8', '3'],
    ['8', '10'],
    ['3', '1'],
    ['3', '6'],
    ['10', '14'],
  ];

  const frames: readonly {
    readonly active: string;
    readonly visited: readonly string[];
    readonly line: number;
    readonly note: string;
  }[] = [
    { active: '8', visited: [], line: 2, note: 'Plan: at each BST node, go left if target < node.val, else go right. Start at root 8, target=6.' },
    { active: '3', visited: ['8'], line: 7, note: '6 < 8 -> discard right subtree and move left to node 3.' },
    { active: '6', visited: ['8', '3'], line: 9, note: '6 > 3 -> move right to node 6.' },
    { active: '6', visited: ['8', '3'], line: 5, note: 'Match! curr.val == 6. Return node 6.' },
  ];

  const steps: TraceStep[] = frames.map((f, idx): TraceStep => ({
    stepIndex: idx,
    line: f.line,
    event: 'preset',
    functionName: 'search_bst',
    locals: { curr: f.active, target: '6' },
    structures: [
      {
        kind: 'tree',
        name: 'Binary Search Tree',
        nodes: baseNodes.map((n) => ({
          ...n,
          state:
            n.id === f.active
              ? 'active'
              : f.visited.includes(n.id)
                ? 'visited'
                : 'default',
        })),
        edges: baseEdges.map(([from, to]) => ({
          from,
          to,
          directed: true,
          state: to === f.active ? 'active' : 'default',
        })),
      },
    ],
    stdout: '',
    note: f.note,
  }));

  return {
    id: 'preset-bst',
    title: 'Binary Search Tree (BST)',
    category: 'search',
    summary: 'O(h) search pruning half the tree at each node using the BST invariant.',
    complexity: {
      time: 'O(h) (O(log n) balanced)',
      space: 'O(1)',
      why: 'Follows a single root-to-target path of height h using one `curr` pointer.',
    },
    defaultInput: 'root = [8, 3, 10, 1, 6, null, 14], val = 6',
    codeSnippet,
    trace: {
      language: 'preset',
      entryPoint: 'search_bst',
      steps,
      returnValue: 'TreeNode(6)',
      stdout: '',
      durationMs: 1,
      truncated: false,
    },
  };
}

function makeLinkedListPreset(): AlgorithmPreset {
  const codeSnippet = `def reverse_list(head):
    prev = None
    curr = head
    while curr:
        nxt = curr.next
        curr.next = prev
        prev = curr
        curr = nxt
    return prev`;

  const frames: readonly {
    readonly nodes: readonly { readonly id: string; readonly label: string; readonly active: boolean }[];
    readonly prev: string;
    readonly curr: string;
    readonly line: number;
    readonly note: string;
  }[] = [
    {
      nodes: [
        { id: '1', label: '1', active: true },
        { id: '2', label: '2', active: false },
        { id: '3', label: '3', active: false },
        { id: '4', label: '4', active: false },
      ],
      prev: 'None',
      curr: '1',
      line: 3,
      note: 'Plan: flip each node.next pointer to point backward to `prev`. Start with prev=None, curr=1.',
    },
    {
      nodes: [
        { id: '1', label: '1 → None', active: false },
        { id: '2', label: '2', active: true },
        { id: '3', label: '3', active: false },
        { id: '4', label: '4', active: false },
      ],
      prev: '1',
      curr: '2',
      line: 6,
      note: 'Point 1.next = None, advance prev=1, curr=2.',
    },
    {
      nodes: [
        { id: '2', label: '2 → 1', active: false },
        { id: '1', label: '1', active: false },
        { id: '3', label: '3', active: true },
        { id: '4', label: '4', active: false },
      ],
      prev: '2',
      curr: '3',
      line: 6,
      note: 'Point 2.next = 1, advance prev=2, curr=3.',
    },
    {
      nodes: [
        { id: '4', label: '4', active: true },
        { id: '3', label: '3', active: false },
        { id: '2', label: '2', active: false },
        { id: '1', label: '1', active: false },
      ],
      prev: '4',
      curr: 'None',
      line: 9,
      note: 'All pointers reversed! Return prev=4 -> 3 -> 2 -> 1.',
    },
  ];

  const steps: TraceStep[] = frames.map((f, idx): TraceStep => ({
    stepIndex: idx,
    line: f.line,
    event: 'preset',
    functionName: 'reverse_list',
    locals: { prev: f.prev, curr: f.curr },
    structures: [
      {
        kind: 'linked_list',
        name: 'Linked List',
        nodes: f.nodes.map((n) => ({
          id: n.id,
          label: n.label,
          state: n.active ? 'active' : 'default',
        })),
        cycleToIndex: null,
      },
    ],
    stdout: '',
    note: f.note,
  }));

  return {
    id: 'preset-linked-list',
    title: 'Linked List (Reverse)',
    category: 'hashing',
    summary: 'In-place pointer reversal using prev, curr, and nxt in O(1) space.',
    complexity: {
      time: 'O(n)',
      space: 'O(1)',
      why: 'Visits each node once to reverse its next pointer; uses only 3 pointer variables.',
    },
    defaultInput: 'head = [1, 2, 3, 4]',
    codeSnippet,
    trace: {
      language: 'preset',
      entryPoint: 'reverse_list',
      steps,
      returnValue: '[4, 3, 2, 1]',
      stdout: '',
      durationMs: 1,
      truncated: false,
    },
  };
}

function makeBitmaskPreset(): AlgorithmPreset {
  const codeSnippet = `def subsets_bitmask(nums):
    n = len(nums)
    res = []
    for mask in range(1 << n):
        sub = [nums[i] for i in range(n) if mask & (1 << i)]
        res.append(sub)
    return res`;

  const nums = [1, 2, 3];
  const masks: readonly { readonly mask: number; readonly bits: readonly number[]; readonly sub: readonly number[]; readonly note: string }[] = [
    { mask: 0, bits: [0, 0, 0], sub: [], note: 'Plan: each bit i in `mask` (0..7) decides whether nums[i] is included. mask=0 (000) -> [].' },
    { mask: 1, bits: [0, 0, 1], sub: [1], note: 'mask=1 (001): bit 0 is 1 -> pick nums[0]=1 -> [1].' },
    { mask: 3, bits: [0, 1, 1], sub: [1, 2], note: 'mask=3 (011): bits 0,1 are 1 -> pick [1, 2].' },
    { mask: 5, bits: [1, 0, 1], sub: [1, 3], note: 'mask=5 (101): bits 0,2 are 1 -> pick [1, 3].' },
    { mask: 7, bits: [1, 1, 1], sub: [1, 2, 3], note: 'mask=7 (111): all bits are 1 -> pick [1, 2, 3]. All 2^3 = 8 subsets generated!' },
  ];

  const steps: TraceStep[] = masks.map((m, idx): TraceStep => ({
    stepIndex: idx,
    line: idx === 0 ? 4 : 5,
    event: 'preset',
    functionName: 'subsets_bitmask',
    locals: {
      mask: `${m.mask} (0b${m.bits.join('')})`,
      subset: JSON.stringify(m.sub),
    },
    structures: [
      {
        kind: 'array',
        name: `Bitmask (mask = ${m.mask})`,
        items: m.bits,
        pointers: {},
        activeIndices: m.bits.flatMap((b, i) => (b === 1 ? [i] : [])),
        visitedIndices: [],
      },
      {
        kind: 'array',
        name: 'nums',
        items: nums,
        pointers: {},
        activeIndices: m.bits
          .slice()
          .reverse()
          .flatMap((b, i) => (b === 1 ? [i] : [])),
        visitedIndices: [],
      },
    ],
    stdout: JSON.stringify(m.sub),
    note: m.note,
  }));

  return {
    id: 'preset-bitmask',
    title: 'Bitmask (Subsets)',
    category: 'dp',
    summary: 'Enumerates all 2^n subsets by testing bit flags in an integer mask.',
    complexity: {
      time: 'O(n · 2^n)',
      space: 'O(n · 2^n)',
      why: 'Iterates over 2^n masks and checks n bits per mask; output stores all 2^n subsets.',
    },
    defaultInput: 'nums = [1, 2, 3]',
    codeSnippet,
    trace: {
      language: 'preset',
      entryPoint: 'subsets_bitmask',
      steps,
      returnValue: '[[], [1], [2], [1,2], [3], [1,3], [2,3], [1,2,3]]',
      stdout: '',
      durationMs: 1,
      truncated: false,
    },
  };
}

function makeJumpGamePreset(): AlgorithmPreset {
  const name: string = 'can_jump';
  const nums: readonly number[] = [2, 3, 1, 1, 4];
  const codeSnippet: string = `def can_jump(nums):
    farthest = 0
    for i, jump in enumerate(nums):
        if i > farthest:
            return False
        farthest = max(farthest, i + jump)
        if farthest >= len(nums) - 1:
            return True`;
  const steps: TraceStep[] = [];
  let farthest: number = 0;
  const record = (line: number, index: number, note: string): void => {
    steps.push({
      stepIndex: steps.length, line, event: 'preset', functionName: name, locals: { i: String(index), farthest: String(farthest) },
      structures: [{
        kind: 'array', name: 'nums', items: nums,
        pointers: { i: index, farthest: Math.min(farthest, nums.length - 1) },
        activeIndices: [index], visitedIndices: nums.map((_value: number, position: number): number => position)
          .filter((position: number): boolean => position <= farthest),
      }],
      stdout: '', note,
    });
  };
  record(2, 0, 'Start at index 0. Track the farthest index reachable so far.');
  for (const [index, jump] of nums.entries()) {
    if (index > farthest) {
      record(5, index, 'This index is beyond the reachable range.');
      break;
    }
    farthest = Math.max(farthest, index + jump);
    record(6, index, `Index ${index} extends the reachable range through index ${farthest}.`);
    if (farthest >= nums.length - 1) {
      record(8, index, 'The last index is reachable. Return true.');
      break;
    }
  }
  return {
    id: 'preset-jump-game', title: 'Jump Game (Greedy)', category: 'greedy',
    summary: 'Track the farthest reachable index while scanning left to right.',
    complexity: { time: 'O(n)', space: 'O(1)', why: 'One pass tracks a single reach boundary.' },
    defaultInput: `nums = ${JSON.stringify(nums)}`, codeSnippet,
    trace: {
      language: 'preset', entryPoint: name, steps, returnValue: String(farthest >= nums.length - 1),
      stdout: '', durationMs: 1, truncated: false,
    },
  };
}

export const EXTRA_PRESETS: readonly AlgorithmPreset[] = [
  makeTwoSumPreset(),
  makeJumpGamePreset(),
  makeBubbleSortPreset(),
  makeQuickSortPreset(),
  makeBinarySearchPreset(),
  makeDijkstraPreset(),
  makeStackPreset(),
  makeQueuePreset(),
  makeTriePreset(),
  makeBstPreset(),
  makeLinkedListPreset(),
  makeBitmaskPreset(),
];
