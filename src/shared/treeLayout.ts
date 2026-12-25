import type { VisualEdge, VisualNode } from './types';

export interface Point2D {
  readonly x: number;
  readonly y: number;
}

/**
 * Computes a clean top-down hierarchical (x, y) layout in normalized [0..1]
 * coordinates for trees, centering each parent over its children.
 */
export function computeTreeLayout(
  nodes: readonly VisualNode[],
  edges: readonly VisualEdge[],
): ReadonlyMap<string, Point2D> {
  const coords = new Map<string, Point2D>();
  if (nodes.length === 0) return coords;

  const childrenMap = new Map<string, string[]>();
  const inDegree = new Map<string, number>();

  for (const node of nodes) {
    childrenMap.set(node.id, []);
    inDegree.set(node.id, 0);
  }
  for (const edge of edges) {
    if (edge.from === edge.to) continue;
    const list = childrenMap.get(edge.from);
    if (list !== undefined) {
      list.push(edge.to);
    }
    inDegree.set(edge.to, (inDegree.get(edge.to) ?? 0) + 1);
  }

  const rootId: string =
    nodes.find((n) => (inDegree.get(n.id) ?? 0) === 0)?.id ?? nodes[0]!.id;

  const rawPos = new Map<string, { readonly slot: number; readonly depth: number }>();
  const visited = new Set<string>();
  let nextSlot = 0;
  let maxDepth = 0;

  function place(id: string, depth: number): number {
    if (visited.has(id)) {
      return rawPos.get(id)?.slot ?? nextSlot;
    }
    visited.add(id);
    maxDepth = Math.max(maxDepth, depth);

    const children = (childrenMap.get(id) ?? []).filter((c) => !visited.has(c));
    let slot: number;
    if (children.length === 0) {
      slot = nextSlot;
      nextSlot += 1;
    } else if (children.length === 1) {
      const childSlot = place(children[0]!, depth + 1);
      slot = childSlot;
    } else {
      const childSlots = children.map((c) => place(c, depth + 1));
      const first = childSlots[0] ?? 0;
      const last = childSlots[childSlots.length - 1] ?? first;
      slot = (first + last) / 2;
    }

    rawPos.set(id, { slot, depth });
    return slot;
  }

  place(rootId, 0);

  // Place any disconnected nodes cleanly at the end
  for (const node of nodes) {
    if (!visited.has(node.id)) {
      place(node.id, 0);
    }
  }

  const maxSlot = Math.max(1, nextSlot - 1);
  for (const [id, pos] of rawPos.entries()) {
    const xNorm = nextSlot <= 1 ? 0.5 : pos.slot / maxSlot;
    const yNorm = maxDepth === 0 ? 0.5 : pos.depth / maxDepth;
    coords.set(id, { x: xNorm, y: yNorm });
  }

  return coords;
}
