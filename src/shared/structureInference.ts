import { err, makeError, ok, type Result } from './result';
import type {
  ArrayConnection,
  DryRunRequest,
  ScalarValue,
  VisualEdge,
  VisualNode,
  VisualStructure,
} from './types';

export type ParsedTestInputs = {
  readonly kind: 'named';
  readonly args: Readonly<Record<string, unknown>>;
} | {
  readonly kind: 'positional';
  readonly args: readonly unknown[];
};

/**
 * Splits a top-level comma-separated argument string without splitting inside
 * brackets, braces, parentheses, or quotes.
 */
function splitTopLevelCommas(raw: string): string[] {
  const parts: string[] = [];
  let current = '';
  let depth = 0;
  let quote: '"' | "'" | null = null;
  let escaped = false;

  for (let i = 0; i < raw.length; i += 1) {
    const ch: string = raw[i] ?? '';
    if (escaped) {
      current += ch;
      escaped = false;
      continue;
    }
    if (ch === '\\' && quote !== null) {
      current += ch;
      escaped = true;
      continue;
    }
    if (quote !== null) {
      current += ch;
      if (ch === quote) {
        quote = null;
      }
      continue;
    }
    if (ch === '"' || ch === "'") {
      quote = ch;
      current += ch;
      continue;
    }
    if (ch === '[' || ch === '{' || ch === '(') {
      depth += 1;
      current += ch;
      continue;
    }
    if (ch === ']' || ch === '}' || ch === ')') {
      depth = Math.max(0, depth - 1);
      current += ch;
      continue;
    }
    if ((ch === ',' || ch === '\n') && depth === 0) {
      const trimmed: string = current.trim();
      if (trimmed.length > 0) {
        parts.push(trimmed);
      }
      current = '';
      continue;
    }
    current += ch;
  }

  const tail: string = current.trim();
  if (tail.length > 0) {
    parts.push(tail);
  }
  return parts;
}

function parseJsonLikeValue(raw: string): Result<unknown> {
  const trimmed: string = raw.trim();
  if (trimmed.length === 0) {
    return err(makeError('INVALID_INPUT', 'Empty value in test case input.'));
  }

  // Normalize Python literals (True/False/None) and single-quoted strings outside double-quoted strings
  let normalized = '';
  let inDouble = false;
  let inSingle = false;
  let escaped = false;
  for (let i = 0; i < trimmed.length; i += 1) {
    const ch: string = trimmed[i] ?? '';
    if (escaped) {
      normalized += ch;
      escaped = false;
      continue;
    }
    if (ch === '\\' && (inDouble || inSingle)) {
      normalized += ch;
      escaped = true;
      continue;
    }
    if (!inSingle && ch === '"') {
      inDouble = !inDouble;
      normalized += ch;
      continue;
    }
    if (!inDouble && ch === "'") {
      inSingle = !inSingle;
      normalized += '"';
      continue;
    }
    if (inSingle && ch === '"') {
      normalized += '\\"';
      continue;
    }
    normalized += ch;
  }

  normalized = normalized
    .replace(/\bTrue\b/g, 'true')
    .replace(/\bFalse\b/g, 'false')
    .replace(/\bNone\b/g, 'null')
    .replace(/([{,]\s*)(\d+)\s*:/g, '$1"$2":');

  try {
    return ok(JSON.parse(normalized));
  } catch (e: unknown) {
    const msg: string = e instanceof Error ? e.message : String(e);
    return err(
      makeError(
        'INVALID_INPUT',
        `Could not parse test case value: ${trimmed}`,
        msg,
      ),
    );
  }
}

/**
 * Parses LeetCode-style test case input such as:
 *   "nums = [2, 7, 11, 15], target = 9"
 * or positional:
 *   "[2, 7, 11, 15], 9"
 */
export function parseTestCaseInput(rawInput: string): Result<ParsedTestInputs> {
  const trimmed: string = rawInput.trim();
  if (trimmed.length === 0) {
    return ok({ kind: 'positional', args: [] });
  }

  const tokens: string[] = splitTopLevelCommas(trimmed);
  const hasNamed: boolean = tokens.some((t) => /^[a-zA-Z_][a-zA-Z0-9_]*\s*=/.test(t));

  if (hasNamed) {
    const args: Record<string, unknown> = Object.create(null);
    for (const token of tokens) {
      const match: RegExpMatchArray | null = token.match(/^([a-zA-Z_][a-zA-Z0-9_]*)\s*=\s*([\s\S]+)$/);
      if (match === null) {
        return err(
          makeError(
            'INVALID_INPUT',
            `Mixed named and unnamed arguments near "${token}". Use "name = value" for all arguments or none.`,
          ),
        );
      }
      const key: string = match[1] ?? '';
      if (Object.prototype.hasOwnProperty.call(args, key)) {
        return err(makeError('INVALID_INPUT', `Duplicate argument "${key}". Give each named argument a unique name.`));
      }
      const valRaw: string = match[2] ?? '';
      const parsed = parseJsonLikeValue(valRaw);
      if (!parsed.ok) {
        return parsed;
      }
      args[key] = parsed.value;
    }
    return ok({ kind: 'named', args });
  }

  const positional: unknown[] = [];
  for (const token of tokens) {
    const parsed = parseJsonLikeValue(token);
    if (!parsed.ok) {
      return parsed;
    }
    positional.push(parsed.value);
  }
  return ok({ kind: 'positional', args: positional });
}

function isScalar(v: unknown): v is ScalarValue {
  return (
    v === null ||
    typeof v === 'string' ||
    typeof v === 'number' ||
    typeof v === 'boolean'
  );
}

function isScalarArray(v: unknown): v is ScalarValue[] {
  return Array.isArray(v) && v.every(isScalar);
}

function isMatrix(v: unknown): v is ScalarValue[][] {
  return (
    Array.isArray(v) &&
    v.length > 0 &&
    v.every((row) => Array.isArray(row) && row.every(isScalar))
  );
}

function isEdgeList(v: unknown): v is [number | string, number | string][] {
  return (
    Array.isArray(v) &&
    v.length > 0 &&
    v.every(
      (item) =>
        Array.isArray(item) &&
        (item.length === 2 || item.length === 3) &&
        (typeof item[0] === 'number' || typeof item[0] === 'string') &&
        (typeof item[1] === 'number' || typeof item[1] === 'string'),
    )
  );
}

function isAdjacencyDict(v: unknown): v is Record<string, (string | number)[]> {
  if (typeof v !== 'object' || v === null || Array.isArray(v)) {
    return false;
  }
  const entries = Object.entries(v);
  if (entries.length === 0) return false;
  return entries.every(
    ([, neighbors]) =>
      Array.isArray(neighbors) &&
      neighbors.every((n) => typeof n === 'string' || typeof n === 'number'),
  );
}

function buildGraphFromEdges(
  name: string,
  edgesRaw: readonly [number | string, number | string][],
  activeId: string | null,
): VisualStructure {
  const nodeIds = new Set<string>();
  const edges: VisualEdge[] = [];

  for (const pair of edgesRaw) {
    const from = String(pair[0]);
    const to = String(pair[1]);
    nodeIds.add(from);
    nodeIds.add(to);
    edges.push({
      from,
      to,
      directed: false,
      state: from === activeId || to === activeId ? 'active' : 'default',
    });
  }

  const nodes: VisualNode[] = [...nodeIds].map((id) => ({
    id,
    label: id,
    state: id === activeId ? 'active' : 'default',
  }));

  return { kind: 'graph', name, nodes, edges };
}

function buildGraphFromAdjDict(
  name: string,
  adj: Readonly<Record<string, readonly (string | number)[]>>,
  activeId: string | null,
): VisualStructure {
  const nodeIds = new Set<string>(Object.keys(adj));
  const edges: VisualEdge[] = [];

  for (const [from, neighbors] of Object.entries(adj)) {
    for (const rawTo of neighbors) {
      const to = String(rawTo);
      nodeIds.add(to);
      edges.push({
        from,
        to,
        directed: true,
        state: from === activeId || to === activeId ? 'active' : 'default',
      });
    }
  }

  const nodes: VisualNode[] = [...nodeIds].map((id) => ({
    id,
    label: id,
    state: id === activeId ? 'active' : 'default',
  }));

  return { kind: 'graph', name, nodes, edges };
}

function isSerializedTree(v: unknown): v is {
  readonly __type: 'TreeNode';
  readonly val: ScalarValue;
  readonly left: unknown;
  readonly right: unknown;
} {
  return (
    typeof v === 'object' &&
    v !== null &&
    (v as Record<string, unknown>)['__type'] === 'TreeNode'
  );
}

function isSerializedList(v: unknown): v is {
  readonly __type: 'ListNode';
  readonly nodes: readonly ScalarValue[];
} {
  return (
    typeof v === 'object' &&
    v !== null &&
    (v as Record<string, unknown>)['__type'] === 'ListNode' &&
    Array.isArray((v as Record<string, unknown>)['nodes'])
  );
}

function buildTreeStructure(name: string, root: unknown): VisualStructure {
  const nodes: VisualNode[] = [];
  const edges: VisualEdge[] = [];
  let counter = 0;

  function walk(node: unknown, parentId: string | null): void {
    if (!isSerializedTree(node)) return;
    const id = String(counter);
    counter += 1;
    nodes.push({
      id,
      label: String(node.val),
      state: parentId === null ? 'active' : 'default',
    });
    if (parentId !== null) {
      edges.push({
        from: parentId,
        to: id,
        directed: true,
        state: 'default',
      });
    }
    walk(node.left, id);
    walk(node.right, id);
  }

  walk(root, null);
  return { kind: 'tree', name, nodes, edges };
}

function isScalarDict(v: unknown): v is Record<string, ScalarValue> {
  if (typeof v !== 'object' || v === null || Array.isArray(v)) {
    return false;
  }
  return Object.values(v).every(isScalar);
}

/**
 * Infers visual structures (arrays, matrices, heaps, graphs, maps) from a step's
 * runtime variable snapshot.
 */
export function inferVisualStructures(
  rawLocals: Readonly<Record<string, unknown>>,
  topic: DryRunRequest['structureHint'] = 'auto',
): VisualStructure[] {
  const hint: DryRunRequest['structureHint'] = topic === 'greedy' ? 'auto' : topic;
  const structures: VisualStructure[] = [];
  const pointerCandidates: Record<string, number> = {};
  let activeNodeId: string | null = null;

  for (const [key, val] of Object.entries(rawLocals)) {
    if (typeof val === 'number' && Number.isInteger(val) && val >= 0 && val < 500) {
      if (['i', 'j', 'k', 'l', 'r', 'left', 'right', 'mid', 'idx', 'index', 'ptr'].includes(key)) {
        pointerCandidates[key] = val;
      }
      if (['node', 'u', 'v', 'curr', 'cur', 'current'].includes(key)) {
        activeNodeId = String(val);
      }
    } else if (typeof val === 'string' && ['node', 'u', 'v', 'curr', 'cur', 'current'].includes(key)) {
      activeNodeId = val;
    }
  }

  for (const [name, val] of Object.entries(rawLocals)) {
    if (name.startsWith('__')) continue;

    if (isSerializedTree(val)) {
      structures.push(buildTreeStructure(name, val));
      continue;
    }

    if (isSerializedList(val)) {
      structures.push({
        kind: 'linked_list',
        name,
        nodes: val.nodes.map((item, idx) => ({
          id: String(idx),
          label: String(item),
          state: idx === 0 ? 'active' : 'default',
        })),
        cycleToIndex: null,
      });
      continue;
    }

    if (isAdjacencyDict(val) && (hint === 'auto' || hint === 'graph')) {
      structures.push(buildGraphFromAdjDict(name, val, activeNodeId));
      continue;
    }

    if (isEdgeList(val) && (hint === 'graph' || name.toLowerCase().includes('edge'))) {
      structures.push(buildGraphFromEdges(name, val, activeNodeId));
      continue;
    }

    if (isMatrix(val)) {
      structures.push({
        kind: 'matrix',
        name,
        rows: val,
        activeCells: [],
        visitedCells: [],
      });
      continue;
    }

    if (isScalarArray(val)) {
      const lower = name.toLowerCase();
      if (
        (hint === 'heap' || lower.includes('heap') || lower === 'pq' || lower === 'h') &&
        val.every((x): x is string | number => typeof x === 'number' || typeof x === 'string')
      ) {
        structures.push({
          kind: 'heap',
          name,
          items: val,
          activeIndices: [],
        });
        continue;
      }

      if (hint === 'linked_list') {
        structures.push({
          kind: 'linked_list',
          name,
          nodes: val.map((item, idx) => ({
            id: String(idx),
            label: String(item),
            state: Object.values(pointerCandidates).includes(idx) ? 'active' : 'default',
          })),
          cycleToIndex: null,
        });
        continue;
      }

      if (
        (hint === 'union_find' || lower === 'parent' || lower === 'par') &&
        val.every((x): x is number => typeof x === 'number' && Number.isInteger(x) && x >= 0)
      ) {
        structures.push({
          kind: 'graph',
          name: `${name} (DSU Forest)`,
          nodes: val.map((_, idx) => ({
            id: String(idx),
            label: String(idx),
            state: Object.values(pointerCandidates).includes(idx) ? 'active' : 'default',
          })),
          edges: val.map((parentIdx, idx) => ({
            from: String(idx),
            to: String(parentIdx),
            directed: true,
            state: 'default',
          })),
        });
      }

      const relevantPointers: Record<string, number> = {};
      const activeIndices: number[] = [];
      for (const [pKey, pVal] of Object.entries(pointerCandidates)) {
        if (pVal < val.length) {
          relevantPointers[pKey] = pVal;
          activeIndices.push(pVal);
        }
      }

      const connections: ArrayConnection[] = [];
      const ptrEntries = Object.entries(relevantPointers);
      if (ptrEntries.length >= 2) {
        const first = ptrEntries[0];
        const second = ptrEntries[1];
        if (first !== undefined && second !== undefined && first[1] !== second[1]) {
          connections.push({
            fromIndex: first[1],
            toIndex: second[1],
            label: hint === 'binary_search' ? 'search window' : `${first[0]} ↔ ${second[0]}`,
          });
        }
      }

      structures.push({
        kind: 'array',
        name,
        items: val,
        pointers: relevantPointers,
        activeIndices,
        visitedIndices: [],
        connections,
      });
      continue;
    }

    if (
      hint === 'bit_manipulation' &&
      typeof val === 'number' &&
      Number.isInteger(val) &&
      val >= 0 &&
      val <= 65535
    ) {
      const bits: number[] = val
        .toString(2)
        .padStart(8, '0')
        .split('')
        .map((b) => Number(b));
      structures.push({
        kind: 'array',
        name: `${name} (bits = ${val})`,
        items: bits,
        pointers: {},
        activeIndices: bits.flatMap((b, idx) => (b === 1 ? [idx] : [])),
        visitedIndices: [],
      });
      continue;
    }

    if (isScalarDict(val)) {
      const entries: [string, string][] = Object.entries(val).map(([k, v]) => [
        k,
        String(v),
      ]);
      structures.push({
        kind: 'map',
        name,
        entries,
        activeKeys: [],
      });
    }
  }

  return structures;
}
