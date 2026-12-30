import { describe, expect, it } from 'vitest';
import { executeDryRun } from '@main/runners/registry';

async function run(
  code: string,
  testCaseInput: string,
  language: 'javascript' | 'typescript' = 'javascript',
) {
  return executeDryRun({ language, code, testCaseInput, constraints: '', structureHint: 'auto' });
}

describe('JS/TS named-argument binding', () => {
  it('leaves an omitted earlier default parameter at its default value', async () => {
    const res = await run('function f(a = 1, b = 2) {\n  return [a, b];\n}', 'b = 5');
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.value.returnValue).toBe('[1,5]');
    }
  });

  it('binds named inputs by name when they are given out of order', async () => {
    const res = await run('function f(a = 1, b = 2) {\n  return [a, b];\n}', 'b = 5, a = 7');
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.value.returnValue).toBe('[7,5]');
    }
  });

  it('binds out-of-order named inputs by name for required parameters', async () => {
    const res = await run(
      'function twoSum(nums, target) {\n  return [nums.length, target];\n}',
      'target = 9, nums = [2, 7, 11, 15]',
    );
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.value.returnValue).toBe('[4,9]');
    }
  });

  it('keeps the default of a trailing parameter a class method omits', async () => {
    const res = await run(
      `class Solution {
  twoSum(nums, target = 9) {
    return [nums.length, target];
  }
}`,
      'nums = [2, 7, 11, 15]',
    );
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.value.entryPoint).toBe('Solution.twoSum');
      expect(res.value.returnValue).toBe('[4,9]');
    }
  });

  it('binds an omitted earlier default on a TypeScript signature', async () => {
    const res = await run(
      'function f(a: number = 1, b: number = 2): number[] {\n  return [a, b];\n}',
      'b = 5',
      'typescript',
    );
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.value.returnValue).toBe('[1,5]');
    }
  });

  it('reports a named input the entry point does not take', async () => {
    const res = await run('function f(a) {\n  return a;\n}', 'a = 1, nope = 2');
    expect(res.ok).toBe(false);
    if (!res.ok) {
      expect(res.error.code).toBe('INVALID_INPUT');
      expect(res.error.message).toContain('nope');
    }
  });

  it('reports a required parameter the test case does not set', async () => {
    const res = await run('function twoSum(nums, target) {\n  return nums.length;\n}', 'nums = [2, 7]');
    expect(res.ok).toBe(false);
    if (!res.ok) {
      expect(res.error.code).toBe('INVALID_INPUT');
      expect(res.error.message).toContain('target');
    }
  });
});
