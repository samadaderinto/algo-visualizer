import { describe, expect, it } from 'vitest';
import { executeDryRun } from '@main/runners/registry';

const twoMethods = `class Solution {
  helper(n) {
    return n * 2;
  }

  twoSum(nums, target) {
    const seen = new Map();
    for (let i = 0; i < nums.length; i += 1) {
      const want = target - nums[i];
      if (seen.has(want)) {
        return [seen.get(want), i];
      }
      seen.set(nums[i], i);
    }
    return [];
  }
}`;

describe('JS/TS entry point selection', () => {
  it('picks the Solution method whose parameters match named test-case inputs', async () => {
    const res = await executeDryRun({
      language: 'javascript',
      code: twoMethods,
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

  it('picks the Solution method by argument count for positional inputs', async () => {
    const res = await executeDryRun({
      language: 'javascript',
      code: twoMethods,
      testCaseInput: '[2, 7, 11, 15], 9',
      constraints: '',
      structureHint: 'auto',
    });

    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.value.entryPoint).toBe('Solution.twoSum');
      expect(res.value.returnValue).toBe('[0,1]');
    }
  });

  it('picks the TypeScript method that matches the test case when annotations are present', async () => {
    const res = await executeDryRun({
      language: 'typescript',
      code: `class Solution {
  helper(n: number): number {
    return n * 2;
  }

  twoSum(nums: number[], target: number): number[] {
    const seen = new Map<number, number>();
    for (let i = 0; i < nums.length; i += 1) {
      const want = target - nums[i];
      if (seen.has(want)) {
        return [seen.get(want) as number, i];
      }
      seen.set(nums[i] as number, i);
    }
    return [];
  }
}`,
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

  it('picks the top-level function that matches the test case, not the first one defined', async () => {
    const res = await executeDryRun({
      language: 'javascript',
      code: `function helper(n) {
  return n * 2;
}

function twoSum(nums, target) {
  const seen = new Map();
  for (let i = 0; i < nums.length; i += 1) {
    const want = target - nums[i];
    if (seen.has(want)) {
      return [seen.get(want), i];
    }
    seen.set(nums[i], i);
  }
  return [];
}`,
      testCaseInput: 'nums = [2, 7, 11, 15], target = 9',
      constraints: '',
      structureHint: 'auto',
    });

    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.value.entryPoint).toBe('twoSum');
      expect(res.value.returnValue).toBe('[0,1]');
    }
  });

  it('still runs a single-method Solution class', async () => {
    const res = await executeDryRun({
      language: 'javascript',
      code: `class Solution {
  add(a, b) {
    return a + b;
  }
}`,
      testCaseInput: 'a = 2, b = 3',
      constraints: '',
      structureHint: 'auto',
    });

    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.value.entryPoint).toBe('Solution.add');
      expect(res.value.returnValue).toBe('5');
    }
  });
});

describe('JS/TS tree and linked-list values', () => {
  it('wraps a level-order array into a tree argument and serializes the returned tree', async () => {
    const res = await executeDryRun({
      language: 'javascript',
      code: `function invertTree(root) {
  if (!root) {
    return null;
  }
  const left = invertTree(root.left);
  const right = invertTree(root.right);
  root.left = right;
  root.right = left;
  return root;
}`,
      testCaseInput: 'root = [4, 2, 7, 1, 3, 6, 9]',
      constraints: '',
      structureHint: 'tree',
    });

    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.value.entryPoint).toBe('invertTree');
      expect(res.value.returnValue).toBe(
        '{"__type":"TreeNode","val":4,"left":{"__type":"TreeNode","val":7,"left":{"__type":"TreeNode","val":9,"left":null,"right":null},"right":{"__type":"TreeNode","val":6,"left":null,"right":null}},"right":{"__type":"TreeNode","val":2,"left":{"__type":"TreeNode","val":3,"left":null,"right":null},"right":{"__type":"TreeNode","val":1,"left":null,"right":null}}}',
      );
      const last = res.value.steps[res.value.steps.length - 1];
      expect(last?.structures.some((structure) => structure.kind === 'tree')).toBe(true);
    }
  });

  it('wraps an array into a linked list and reports the nodes in order', async () => {
    const res = await executeDryRun({
      language: 'javascript',
      code: `function reverseList(head) {
  let previous = null;
  let current = head;
  while (current) {
    const next = current.next;
    current.next = previous;
    previous = current;
    current = next;
  }
  return previous;
}`,
      testCaseInput: 'head = [1, 2, 3, 4, 5]',
      constraints: '',
      structureHint: 'linked_list',
    });

    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.value.returnValue).toBe('{"__type":"ListNode","nodes":[5,4,3,2,1]}');
    }
  });

  it('does not crash when the returned list contains a cycle', async () => {
    const res = await executeDryRun({
      language: 'javascript',
      code: `function makeCycle(head) {
  let current = head;
  while (current.next) {
    current = current.next;
  }
  current.next = head;
  return head;
}`,
      testCaseInput: 'head = [1, 2, 3]',
      constraints: '',
      structureHint: 'linked_list',
    });

    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.value.returnValue).toBe('{"__type":"ListNode","nodes":[1,2,3]}');
    }
  });
});
