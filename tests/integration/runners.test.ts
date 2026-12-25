import { makeSlidingWindowPreset } from '@shared/slidingWindowPreset';
import { adjacentOperation, structureChanges } from '@shared/traceOperations';
import { appendGeneratedArgument } from '@shared/inputGenerators';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { detectAllCapabilities, executeDryRun } from '@main/runners/registry';
import { createFileVisualizationRepository } from '@main/storage';

describe('Language Runners Integration', () => {
  it('executes a LeetCode Python Solution class with line-by-line trace', async () => {
    const res = await executeDryRun({
      language: 'python',
      code: `class Solution:
    def twoSum(self, nums, target):
        seen = {}
        for i, x in enumerate(nums):
            if target - x in seen:
                return [seen[target - x], i]
            seen[x] = i
        return []`,
      testCaseInput: 'nums = [2, 7, 11, 15], target = 9',
      constraints: '2 <= nums.length <= 10^4',
      structureHint: 'auto',
    });

    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.value.entryPoint).toBe('Solution.twoSum');
      expect(res.value.returnValue).toBe('[0,1]');
      expect(res.value.steps.length).toBeGreaterThan(2);
    }
  });

  it('runs a pasted LeetCode stub that annotates with typing names', async () => {
    const res = await executeDryRun({
      language: 'python',
      code: `class Solution:
    def twoSum(self, nums: List[int], target: int) -> List[int]:
        seen = {}
        for i, x in enumerate(nums):
            if target - x in seen:
                return [seen[target - x], i]
            seen[x] = i
        return []`,
      testCaseInput: 'nums = [2, 7, 11, 15], target = 9',
      constraints: '',
      structureHint: 'auto',
    });

    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.value.entryPoint).toBe('Solution.twoSum');
      expect(res.value.returnValue).toBe('[0,1]');
    }
  });

  it('picks the Solution method that matches the test case, not the alphabetically first one', async () => {
    const res = await executeDryRun({
      language: 'python',
      code: `class Solution:
    def helper(self, n):
        return n * 2

    def twoSum(self, nums, target):
        seen = {}
        for i, x in enumerate(nums):
            if target - x in seen:
                return [seen[target - x], i]
            seen[x] = i
        return []`,
      testCaseInput: 'nums = [2, 7, 11, 15], target = 9',
      constraints: '',
      structureHint: 'auto',
    });

    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.value.entryPoint).toBe('Solution.twoSum');
      expect(res.value.returnValue).toBe('[0,1]');
    }
  });

  it('matches a Solution method by argument count when the test case is positional', async () => {
    const res = await executeDryRun({
      language: 'python',
      code: `class Solution:
    def helper(self, value):
        return value * 10

    def solve(self, a, b):
        return a + b`,
      testCaseInput: '3, 4',
      constraints: '',
      structureHint: 'auto',
    });

    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.value.entryPoint).toBe('Solution.solve');
      expect(res.value.returnValue).toBe('7');
    }
  });

  it('runs a non-Two-Sum function with independently generated arguments', async (): Promise<void> => {
    const values: ReturnType<typeof appendGeneratedArgument> = appendGeneratedArgument('', 'sorted_array', 'values');
    if (!values.ok) throw new Error(values.error.message);
    const input: ReturnType<typeof appendGeneratedArgument> = appendGeneratedArgument(values.value, 'text', 'label');
    if (!input.ok) throw new Error(input.error.message);
    const result: Awaited<ReturnType<typeof executeDryRun>> = await executeDryRun({
      language: 'javascript',
      code: 'function measure(values, label) { return values.length + label.length; }',
      testCaseInput: input.value,
      constraints: '',
    });
    expect(result).toMatchObject({ ok: true, value: { returnValue: '16' } });
  });

  it('executes a JavaScript function dry-run', async () => {
    const res = await executeDryRun({
      language: 'javascript',
      code: `function add(a, b) {
  console.log("adding", a, b);
  return a + b;
}`,
      testCaseInput: 'a = 4, b = 5',
      constraints: '',
    });

    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.value.returnValue).toBe('9');
      expect(res.value.stdout).toContain('adding 4 5');
      expect(res.value.steps.length).toBeGreaterThan(2);
    }
  });

  it('handles JS braceless if and named parameter order accurately', async () => {
    const res = await executeDryRun({
      language: 'javascript',
      code: `function subtract(b, a) {
  if (a < b)
    return 0;
  return a - b;
}`,
      testCaseInput: 'a = 10, b = 3',
      constraints: '',
    });

    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.value.returnValue).toBe('7');
    }
  });

  it('automatically wraps level-order arrays into TreeNode for Python tree solutions', async () => {
    const res = await executeDryRun({
      language: 'python',
      code: `class Solution:
    def maxDepth(self, root):
        if not root:
            return 0
        return 1 + max(self.maxDepth(root.left), self.maxDepth(root.right))`,
      testCaseInput: 'root = [3, 9, 20, null, null, 15, 7]',
      constraints: '',
      structureHint: 'tree',
    });

    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.value.returnValue).toBe('3');
      expect(res.value.steps.some((s) => (s.callStack?.length ?? 0) > 1)).toBe(true);
      expect(res.value.steps.some((s) => s.structures.some((st) => st.kind === 'tree'))).toBe(true);
    }
  });

  it('detects all 18 LeetCode languages', async () => {
    const caps = await detectAllCapabilities();
    expect(caps.length).toBe(18);
  });

  it('returns SYNTAX_ERROR on invalid Python syntax', async () => {
    const res = await executeDryRun({
      language: 'python',
      code: 'def broken(:\n  pass',
      testCaseInput: '',
      constraints: '',
    });

    expect(res.ok).toBe(false);
    if (!res.ok) {
      expect(res.error.code).toBe('SYNTAX_ERROR');
    }
  });
});

describe('Local Storage Repository Integration', () => {
  it('saves, lists, loads, and deletes visualizations on disk', async () => {
    const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'algo-vis-store-'));
    try {
      const repo = createFileVisualizationRepository(tmpDir);
      const saved = await repo.save({
        title: 'LeetCode 400 Nth Digit',
        problemRef: 'LeetCode 400',
        problemPlatform: 'LeetCode',
        structureHint: 'greedy',
        problemUrl: ' https://leetcode.com/problems/nth-digit/ ',
        language: 'python',
        code: 'class Solution:\n  def findNthDigit(self, n): return n',
        testCaseInput: 'n = 11',
        constraints: '1 <= n <= 2^31 - 1',
        notes: 'Binary search or digit-length grouping',
        trace: null,
      });

      expect(saved.ok).toBe(true);
      if (!saved.ok) return;

      await fs.writeFile(path.join(tmpDir, 'broken.json'), '{');
      await fs.writeFile(path.join(tmpDir, 'incomplete.json'), JSON.stringify({ ...saved.value, constraints: null }));
      await fs.writeFile(path.join(tmpDir, 'malformed-cases.json'), JSON.stringify({ ...saved.value, testCases: [null] }));
      const listRes = await repo.list();
      expect(listRes.ok).toBe(true);
      if (listRes.ok) {
        expect(listRes.value.length).toBe(1);
        expect(listRes.value[0]?.title).toBe('LeetCode 400 Nth Digit');
      }

      const loaded = await repo.getById(saved.value.id);
      expect(loaded).toMatchObject({ ok: true, value: { structureHint: 'greedy', problemPlatform: 'LeetCode', problemUrl: 'https://leetcode.com/problems/nth-digit/' } });

      await fs.writeFile(path.join(tmpDir, 'group1.json'), JSON.stringify({ ...saved.value, id: 'group.1' }));
      expect(await repo.save({ ...saved.value, id: 'group1', title: 'Independent' })).toMatchObject({ ok: true });
      expect(await repo.getById('group.1')).toMatchObject({ ok: true, value: { title: saved.value.title } });
      expect(await repo.remove('group.1')).toMatchObject({ ok: true });
      expect(await repo.getById('group1')).toMatchObject({ ok: true, value: { title: 'Independent' } });
      const removed = await repo.remove(saved.value.id);
      expect(removed.ok).toBe(true);
    } finally {
      await fs.rm(tmpDir, { recursive: true, force: true });
    }
  });
});

it('locates a real Python list mutation during operation playback', async (): Promise<void> => {
  const result = await executeDryRun({ language: 'python', code: 'def solve(nums):\n    nums[0] = 8\n    return nums', testCaseInput: 'nums = [2, 3]', constraints: '', structureHint: 'array' });
  expect(result.ok).toBe(true);
  if (!result.ok) return;
  const steps = result.value.steps;
  const changes: string[] = [];
  for (let index: number = 0; index < steps.length - 1;) {
    index = adjacentOperation(steps, index, 1);
    for (const structure of steps[index]!.structures) changes.push(...structureChanges(steps[index - 1], structure));
  }
  expect(changes).toContain('[0]: 2 → 8');
});

it('retains a named Python argument called __proto__', async (): Promise<void> => {
  const result = await executeDryRun({ language: 'python', code: 'def solve(__proto__):\n    return __proto__', testCaseInput: '__proto__ = 7', constraints: '' });
  expect(result).toMatchObject({ ok: true, value: { returnValue: '7' } });
});

it('matches the sliding window preset result when its Python code runs', async (): Promise<void> => {
  const preset = makeSlidingWindowPreset();
  const result = await executeDryRun({
    language: 'python',
    code: preset.codeSnippet,
    testCaseInput: preset.defaultInput,
    constraints: '',
  });
  expect(result).toMatchObject({ ok: true, value: { returnValue: preset.trace.returnValue } });
});
