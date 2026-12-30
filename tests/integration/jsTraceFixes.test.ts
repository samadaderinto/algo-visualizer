import { describe, expect, it } from 'vitest';
import { executeDryRun } from '@main/runners/registry';

async function run(code: string, testCaseInput: string, structureHint: 'auto' | 'array' | 'tree' | 'linked_list' = 'auto') {
  const res = await executeDryRun({ language: 'javascript', code, testCaseInput, constraints: '', structureHint });
  expect(res.ok).toBe(true);
  if (!res.ok) throw new Error(res.error.message);
  return res.value;
}

describe('JS/TS trace fixes', () => {
  it('shows the input as it was before the call, not after the solution mutated it', async () => {
    const mutating = `class Solution {
  invertTree(root) {
    if (root === null) return null;
    const left = root.left;
    root.left = root.right;
    root.right = left;
    return root;
  }
}`;
    const untouched = `class Solution {
  invertTree(root) {
    return root;
  }
}`;

    const mutated = await run(mutating, 'root = [4, 2, 7, 1, 3, 6, 9]', 'tree');
    const plain = await run(untouched, 'root = [4, 2, 7, 1, 3, 6, 9]', 'tree');

    // The entry step must describe the test case, so a mutating and a non-mutating solution
    // agree about the starting position.
    expect(JSON.stringify(mutated.steps[0]?.structures)).toBe(
      JSON.stringify(plain.steps[0]?.structures),
    );
  });

  it('keeps the starting list visible when the solution reverses it in place', async () => {
    const mutating = `function reverseList(head) {
  let prev = null;
  let current = head;
  while (current !== null) {
    const next = current.next;
    current.next = prev;
    prev = current;
    current = next;
  }
  return prev;
}`;
    const untouched = `function reverseList(head) {
  return head;
}`;

    const reversed = await run(mutating, 'head = [1, 2, 3]', 'linked_list');
    const plain = await run(untouched, 'head = [1, 2, 3]', 'linked_list');
    expect(JSON.stringify(reversed.steps[0]?.structures)).toBe(
      JSON.stringify(plain.steps[0]?.structures),
    );
    // And the return step still shows the reversed result.
    expect(JSON.stringify(reversed.steps[reversed.steps.length - 1]?.structures)).not.toBe(
      JSON.stringify(reversed.steps[0]?.structures),
    );
  });

  it('leaves arrays alone when the topic says array, even for a name like p', async () => {
    const result = await run(
      `function merge(p, q) {
  return p.length + q.length;
}`,
      'p = [1, 2], q = [3]',
      'array',
    );
    expect(result.returnValue).toBe('3');
  });

  it('returns ordinary arrays and deep objects without pretending they are shorter', async () => {
    const arrayResult = await run(
      `function range() {
  return Array.from({ length: 61 }, (_, i) => i);
}`,
      '',
      'array',
    );
    expect(JSON.parse(arrayResult.returnValue)).toHaveLength(61);

    const deepResult = await run(
      `function deep() {
  return { a: { b: { c: { d: { e: { f: { g: 1 } } } } } } };
}`,
      '',
      'array',
    );
    const deep = JSON.parse(deepResult.returnValue) as { a: { b: { c: { d: { e: { f: { g: number } } } } } } };
    expect(deep.a.b.c.d.e.f.g).toBe(1);
  });

  it('prefers the exact parameter match over an earlier helper that shares a parameter', async () => {
    const result = await run(
      `class Solution {
  helper(a, b) {
    return -1;
  }

  target(a) {
    return a * 2;
  }
}`,
      'a = 5',
    );
    expect(result.entryPoint).toBe('Solution.target');
    expect(result.returnValue).toBe('10');
  });

  it('runs a single-parameter arrow function', async () => {
    const result = await run(
      `const double = x => x * 2;`,
      'x = 4',
    );
    expect(result.entryPoint).toBe('double');
    expect(result.returnValue).toBe('8');
  });
});
