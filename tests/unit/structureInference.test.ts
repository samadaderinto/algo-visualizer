import { describe, expect, it } from 'vitest';
import {
  inferVisualStructures,
  parseTestCaseInput,
} from '@shared/structureInference';
import { BUILTIN_PRESETS } from '@shared/presets';
import { appendGeneratedArgument, INPUT_GENERATORS, generateTestCaseInput } from '@shared/inputGenerators';
import { formatTraceAsMarkdown } from '@shared/exportFormatter';
import {
  PRESET_LANGUAGE_OPTIONS,
  getPresetCodeForLanguage,
} from '@shared/presetLanguages';
import { computeTreeLayout } from '@shared/treeLayout';
import { formatTraceValue } from '@shared/valueFormatter';

describe('parseTestCaseInput', () => {
  it('rejects duplicate names and retains valid special property names', (): void => {
    expect(parseTestCaseInput('x = 1, x = 2')).toMatchObject({ ok: false, error: { code: 'INVALID_INPUT' } });
    const parsed = parseTestCaseInput('__proto__ = 3');
    if (!parsed.ok) throw new Error(parsed.error.message);
    expect(JSON.stringify(parsed.value.args)).toBe('{"__proto__":3}');
  });

  it('parses LeetCode named arguments', () => {
    const res = parseTestCaseInput('nums = [2, 7, 11, 15], target = 9');
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.value.kind).toBe('named');
      if (res.value.kind === 'named') {
        expect(res.value.args['nums']).toEqual([2, 7, 11, 15]);
        expect(res.value.args['target']).toBe(9);
      }
    }
  });

  it('parses positional arguments with Python literals', () => {
    const res = parseTestCaseInput("[1, 2, None], True, 'abc'");
    expect(res.ok).toBe(true);
    if (res.ok && res.value.kind === 'positional') {
      expect(res.value.args).toEqual([[1, 2, null], true, 'abc']);
    }
  });

  it('parses double-quoted strings containing apostrophes without corruption', () => {
    const res = parseTestCaseInput('s = "it\'s", t = "won\'t"');
    expect(res.ok).toBe(true);
    if (res.ok && res.value.kind === 'named') {
      expect(res.value.args['s']).toBe("it's");
      expect(res.value.args['t']).toBe("won't");
    }
  });

  it('returns INVALID_INPUT on malformed JSON-like value', () => {
    const res = parseTestCaseInput('nums = [1, 2');
    expect(res.ok).toBe(false);
    if (!res.ok) {
      expect(res.error.code).toBe('INVALID_INPUT');
    }
  });
});

describe('inferVisualStructures', () => {
  it('infers array with pointers and heap when hinted', () => {
    const arrStructs = inferVisualStructures({ nums: [10, 20, 30], i: 1 }, 'auto');
    expect(arrStructs[0]?.kind).toBe('array');
    if (arrStructs[0]?.kind === 'array') {
      expect(arrStructs[0].pointers).toEqual({ i: 1 });
    }

    const heapStructs = inferVisualStructures({ pq: [1, 3, 5] }, 'heap');
    expect(heapStructs[0]?.kind).toBe('heap');
  });

  it('infers graph from adjacency dict, DSU forest, linked list, and bit manipulation', () => {
    const structs = inferVisualStructures({ graph: { '0': [1, 2], '1': [2] }, u: 1 }, 'graph');
    expect(structs[0]?.kind).toBe('graph');

    const dsu = inferVisualStructures({ parent: [0, 0, 1] }, 'union_find');
    expect(dsu.some((s) => s.kind === 'graph')).toBe(true);

    const ll = inferVisualStructures({ head: [1, 2, 3] }, 'linked_list');
    expect(ll[0]?.kind).toBe('linked_list');

    const bits = inferVisualStructures({ mask: 5 }, 'bit_manipulation');
    expect(bits[0]?.kind).toBe('array');
  });
});

describe('BUILTIN_PRESETS', () => {
  it('includes sorting, search, graph, string, dp, heap, stack, queue, trie, bst, linked list, bitmask, and hashing presets', () => {
    expect(BUILTIN_PRESETS.length).toBe(18);
    for (const preset of BUILTIN_PRESETS) {
      expect(preset.trace.steps.length).toBeGreaterThan(0);
    }
  });

  it('provides code for all 18 LeetCode languages on every preset', () => {
    expect(PRESET_LANGUAGE_OPTIONS.length).toBe(18);
    for (const preset of BUILTIN_PRESETS) {
      for (const opt of PRESET_LANGUAGE_OPTIONS) {
        const snippet = getPresetCodeForLanguage(preset, opt.id);
        expect(snippet.trim().length).toBeGreaterThan(0);
        expect(snippet).not.toContain('// Input:');
      }
    }
  });
});

describe('Input Generators & Markdown Export', () => {
  it('generates valid inputs for all generator types', () => {
    for (const gen of INPUT_GENERATORS) {
      const sample = generateTestCaseInput(gen.id);
      const parsed = parseTestCaseInput(sample);
      expect(parsed.ok).toBe(true);
    }
  });

  it('adds one positional or named argument and leaves existing input intact', (): void => {
    const positional: ReturnType<typeof appendGeneratedArgument> = appendGeneratedArgument('', 'sorted_array', '');
    if (!positional.ok) throw new Error(positional.error.message);
    const parsed: ReturnType<typeof parseTestCaseInput> = parseTestCaseInput(positional.value);
    expect(parsed).toMatchObject({ ok: true, value: { kind: 'positional', args: [expect.any(Array)] } });

    const named: ReturnType<typeof appendGeneratedArgument> = appendGeneratedArgument('pattern = "a,b"', 'text', 'source');
    expect(named).toMatchObject({ ok: true, value: expect.stringMatching(/^pattern = "a,b", source = "[a-c]{8}"$/) });
    expect(appendGeneratedArgument('pattern = "a,b"', 'integer', '')).toMatchObject({ ok: false });
    expect(appendGeneratedArgument('pattern = "a,b"', 'text', 'pattern')).toMatchObject({ ok: false });
  });

  it('formats Markdown export with notes and complexity', () => {
    const md = formatTraceAsMarkdown({
      title: 'Two Sum',
      problemRef: 'LeetCode 1',
      language: 'python',
      code: 'def f(): pass',
      testCaseInput: 'nums = [1, 2]',
      notes: 'Use hash map',
      trace: BUILTIN_PRESETS[0]!.trace,
    });
    expect(md).toContain('## Notes & Intuition');
    expect(md).toContain('Use hash map');
  });
});

describe('Tree Layout & Value Formatter', () => {
  it('lays out trees top-down with root above children', () => {
    const layout = computeTreeLayout(
      [
        { id: '0', label: '4', state: 'active' },
        { id: '1', label: '2', state: 'default' },
        { id: '2', label: '7', state: 'default' },
      ],
      [
        { from: '0', to: '1', directed: true, state: 'default' },
        { from: '0', to: '2', directed: true, state: 'default' },
      ],
    );
    const root = layout.get('0')!;
    const left = layout.get('1')!;
    const right = layout.get('2')!;
    expect(root.y).toBeLessThan(left.y);
    expect(left.x).toBeLessThan(root.x);
    expect(root.x).toBeLessThan(right.x);
  });

  it('formats serialized TreeNode and ListNode cleanly without raw JSON', () => {
    const treeStr = formatTraceValue({
      __type: 'TreeNode',
      val: 4,
      left: { __type: 'TreeNode', val: 7, left: null, right: null },
      right: { __type: 'TreeNode', val: 2, left: null, right: null },
    });
    expect(treeStr).toBe('TreeNode[4,7,2]');

    const listStr = formatTraceValue({ __type: 'ListNode', nodes: [1, 2, 3] });
    expect(listStr).toBe('ListNode[1 → 2 → 3]');
  });
});

it('shows the greedy reach boundary and still infers data structures', (): void => {
  const preset = BUILTIN_PRESETS.find((item) => item.id === 'preset-jump-game');
  expect(preset?.category).toBe('greedy');
  expect(preset?.trace.returnValue).toBe('true');
  expect(preset?.trace.steps.at(-1)?.structures[0]).toMatchObject({ kind: 'array', pointers: { farthest: 4 } });
  const locals = { graph: { a: ['b'], b: [] }, nums: [2, 3, 1, 1, 4] };
  expect(inferVisualStructures(locals, 'greedy')).toEqual(inferVisualStructures(locals));
});
