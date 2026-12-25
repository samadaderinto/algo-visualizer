import type { ScalarValue } from './types';

interface SerializedTreeNode {
  readonly __type: 'TreeNode';
  readonly val: ScalarValue;
  readonly left: unknown;
  readonly right: unknown;
}

interface SerializedListNode {
  readonly __type: 'ListNode';
  readonly nodes: readonly ScalarValue[];
}

function isSerializedTree(v: unknown): v is SerializedTreeNode {
  return (
    typeof v === 'object' &&
    v !== null &&
    (v as Record<string, unknown>)['__type'] === 'TreeNode'
  );
}

function isSerializedList(v: unknown): v is SerializedListNode {
  return (
    typeof v === 'object' &&
    v !== null &&
    (v as Record<string, unknown>)['__type'] === 'ListNode' &&
    Array.isArray((v as Record<string, unknown>)['nodes'])
  );
}

function treeToLevelOrder(root: SerializedTreeNode): ScalarValue[] {
  const out: ScalarValue[] = [];
  const queue: (SerializedTreeNode | null)[] = [root];

  while (queue.length > 0 && out.length < 63) {
    const node = queue.shift() ?? null;
    if (node === null) {
      out.push(null);
      continue;
    }
    out.push(node.val);
    const leftNode = isSerializedTree(node.left) ? node.left : null;
    const rightNode = isSerializedTree(node.right) ? node.right : null;
    if (leftNode !== null || rightNode !== null || queue.some((q) => q !== null)) {
      queue.push(leftNode, rightNode);
    }
  }

  while (out.length > 0 && out[out.length - 1] === null) {
    out.pop();
  }
  return out;
}

/**
 * Formats a runtime trace value for concise, human-readable display
 * (converting serialized TreeNode / ListNode objects into LeetCode notation).
 */
export function formatTraceValue(val: unknown): string {
  if (isSerializedTree(val)) {
    return `TreeNode${JSON.stringify(treeToLevelOrder(val))}`;
  }
  if (isSerializedList(val)) {
    return `ListNode[${val.nodes.map((n) => String(n)).join(' → ')}]`;
  }
  return JSON.stringify(val ?? null);
}
