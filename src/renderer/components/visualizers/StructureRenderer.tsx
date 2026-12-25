import React, { useState } from 'react';
import { computeTreeLayout } from '@shared/treeLayout';
import type { ArrayConnection, VisualEdge, VisualNode, VisualStructure } from '@shared/types';
import { ThreeGraphView } from './ThreeGraphView';

interface StructureRendererProps {
  readonly structure: VisualStructure;
  readonly previous?: VisualStructure | undefined;
}

function SvgGraph({
  nodes,
  edges,
  isTree = false,
}: {
  readonly nodes: readonly VisualNode[];
  readonly edges: readonly VisualEdge[];
  readonly isTree?: boolean;
}): React.JSX.Element {
  const width = 480;
  const height = 240;
  const coords = new Map<string, { readonly x: number; readonly y: number }>();

  if (isTree) {
    const padX = 48;
    const padY = 34;
    const norm = computeTreeLayout(nodes, edges);
    for (const node of nodes) {
      const p = norm.get(node.id);
      if (p !== undefined) {
        coords.set(node.id, {
          x: padX + p.x * (width - padX * 2),
          y: padY + p.y * (height - padY * 2),
        });
      }
    }
  } else {
    const cx = width / 2;
    const cy = height / 2;
    const radius = Math.min(width, height) * 0.34;
    const count = Math.max(1, nodes.length);
    nodes.forEach((n, idx) => {
      const angle = (idx / count) * Math.PI * 2 - Math.PI / 2;
      coords.set(n.id, {
        x: cx + Math.cos(angle) * radius,
        y: cy + Math.sin(angle) * radius,
      });
    });
  }

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      style={{ width: '100%', height: 240, display: 'block' }}
    >
      {edges.map((edge, idx) => {
        const p1 = coords.get(edge.from);
        const p2 = coords.get(edge.to);
        if (p1 === undefined || p2 === undefined) return null;
        const mx = (p1.x + p2.x) / 2;
        const my = (p1.y + p2.y) / 2;
        return (
          <g key={`${edge.from}-${edge.to}-${idx}`}>
            <line
              x1={p1.x}
              y1={p1.y}
              x2={p2.x}
              y2={p2.y}
              stroke={edge.state === 'active' ? 'var(--accent)' : 'var(--edge-stroke)'}
              strokeWidth={edge.state === 'active' ? 2 : 1.25}
            />
            {edge.weight !== undefined && (
              <text
                x={mx}
                y={my - 4}
                textAnchor="middle"
                fill="var(--text-muted)"
                fontSize={10}
                fontFamily="var(--font-mono)"
              >
                {edge.weight}
              </text>
            )}
          </g>
        );
      })}
      {nodes.map((node) => {
        const pos = coords.get(node.id);
        if (pos === undefined) return null;
        const fill =
          node.state === 'active'
            ? 'var(--accent)'
            : node.state === 'visited'
              ? 'var(--visited-fill)'
              : 'var(--surface)';
        const stroke =
          node.state === 'active' || node.state === 'frontier'
            ? 'var(--accent)'
            : 'var(--node-stroke)';
        const textColor =
          node.state === 'active' ? 'var(--accent-contrast)' : 'var(--text)';

        return (
          <g key={node.id}>
            <circle
              cx={pos.x}
              cy={pos.y}
              r={18}
              fill={fill}
              stroke={stroke}
              strokeWidth={node.state === 'frontier' ? 2 : 1.5}
              strokeDasharray={node.state === 'frontier' ? '3 2' : undefined}
            />
            <text
              x={pos.x}
              y={pos.y + 4}
              textAnchor="middle"
              fill={textColor}
              fontSize={12}
              fontFamily="var(--font-mono)"
            >
              {node.label}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

function SvgHeap({
  items,
  activeIndices,
}: {
  readonly items: readonly (string | number)[];
  readonly activeIndices: readonly number[];
}): React.JSX.Element {
  const width = 480;
  const height = 220;
  const activeSet = new Set(activeIndices);

  const positions = items.map((_, idx) => {
    const level = Math.floor(Math.log2(idx + 1));
    const levelStart = 2 ** level - 1;
    const posInLevel = idx - levelStart;
    const slots = 2 ** level;
    const x = ((posInLevel + 0.5) / slots) * (width - 40) + 20;
    const y = 32 + level * 54;
    return { x, y };
  });

  return (
    <svg viewBox={`0 0 ${width} ${height}`} style={{ width: '100%', height: 220 }}>
      {items.map((_, idx) => {
        if (idx === 0) return null;
        const parentIdx = Math.floor((idx - 1) / 2);
        const childPos = positions[idx];
        const parentPos = positions[parentIdx];
        if (childPos === undefined || parentPos === undefined) return null;
        return (
          <line
            key={`edge-${idx}`}
            x1={parentPos.x}
            y1={parentPos.y}
            x2={childPos.x}
            y2={childPos.y}
            stroke="var(--edge-stroke)"
            strokeWidth={1.25}
          />
        );
      })}
      {items.map((val, idx) => {
        const pos = positions[idx];
        if (pos === undefined) return null;
        const isActive = activeSet.has(idx);
        return (
          <g key={`node-${idx}`}>
            <circle
              cx={pos.x}
              cy={pos.y}
              r={16}
              fill={isActive ? 'var(--accent)' : 'var(--surface)'}
              stroke={isActive ? 'var(--accent)' : 'var(--node-stroke)'}
              strokeWidth={1.5}
            />
            <text
              x={pos.x}
              y={pos.y + 4}
              textAnchor="middle"
              fill={isActive ? 'var(--accent-contrast)' : 'var(--text)'}
              fontSize={11.5}
              fontFamily="var(--font-mono)"
            >
              {String(val)}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

function ArrayConnectionArcs({
  itemCount,
  connections,
}: {
  readonly itemCount: number;
  readonly connections: readonly ArrayConnection[];
}): React.JSX.Element | null {
  if (connections.length === 0 || itemCount === 0) return null;
  const cellSpan = 50;
  const width = Math.max(120, itemCount * cellSpan);
  const height = 42;

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      style={{ width: '100%', maxWidth: width, height, display: 'block', marginTop: 6 }}
    >
      {connections.map((conn, idx) => {
        const x1 = conn.fromIndex * cellSpan + cellSpan / 2;
        const x2 = conn.toIndex * cellSpan + cellSpan / 2;
        const midX = (x1 + x2) / 2;
        const pathD = `M ${x1} ${height - 4} Q ${midX} 4 ${x2} ${height - 4}`;
        return (
          <g key={`${conn.fromIndex}-${conn.toIndex}-${idx}`}>
            <path d={pathD} fill="none" stroke="var(--accent)" strokeWidth={1.5} />
            <circle cx={x1} cy={height - 4} r={3} fill="var(--accent)" />
            <circle cx={x2} cy={height - 4} r={3} fill="var(--accent)" />
            {conn.label !== undefined && (
              <text
                x={midX}
                y={13}
                textAnchor="middle"
                fill="var(--text)"
                fontSize={10}
                fontFamily="var(--font-mono)"
              >
                {conn.label}
              </text>
            )}
          </g>
        );
      })}
    </svg>
  );
}

export function StructureRenderer({ structure, previous }: StructureRendererProps): React.JSX.Element {
  const [use3d, setUse3d] = useState<boolean>(false);

  switch (structure.kind) {
    case 'array': {
      const activeSet = new Set(structure.activeIndices);
      const visitedSet = new Set(structure.visitedIndices);

      const pLeft =
        structure.pointers['left'] ??
        structure.pointers['l'] ??
        structure.pointers['lo'] ??
        structure.pointers['start'];
      const pRight =
        structure.pointers['right'] ??
        structure.pointers['r'] ??
        structure.pointers['hi'] ??
        structure.pointers['end'];

      const hasWindow =
        pLeft !== undefined &&
        pRight !== undefined &&
        pLeft <= pRight &&
        pRight < structure.items.length;

      const windowSlice = hasWindow ? structure.items.slice(pLeft, pRight + 1) : [];
      const windowSum =
        hasWindow && windowSlice.every((x): x is number => typeof x === 'number')
          ? windowSlice.reduce((acc, v) => acc + v, 0)
          : null;

      return (
        <div className="stage-card">
          <div className="row-between">
            <strong>{structure.name}</strong>
            <div className="row">
              {hasWindow && (
                <span className="pill" data-testid="sliding-window-badge">
                  window [{pLeft}..{pRight}] · len={pRight - pLeft + 1}
                  {windowSum !== null ? ` · sum=${windowSum}` : ''}
                </span>
              )}
              <span className="pill">array[{structure.items.length}]</span>
            </div>
          </div>
          <ArrayConnectionArcs
            itemCount={structure.items.length}
            connections={structure.connections ?? []}
          />
          <div className="array-strip">
            {structure.items.map((item, idx) => {
              const ptrLabels = Object.entries(structure.pointers)
                .filter(([, pIdx]) => pIdx === idx)
                .map(([name]) => name);
              const inWindow = hasWindow && idx >= pLeft && idx <= pRight;
              const changed: boolean = previous?.kind === 'array' && (
                previous.items[idx] !== item || ptrLabels.some((name: string): boolean => previous.pointers[name] !== idx)
              );
              const classes = [
                'array-cell',
                activeSet.has(idx) ? 'active' : '',
                visitedSet.has(idx) || inWindow ? 'visited' : '',
              ]
                .filter(Boolean)
                .join(' ');
              return (
                <div key={idx} className={classes} style={changed ? { outline: '2px solid var(--accent)' } : undefined}>
                  {ptrLabels.length > 0 && (
                    <div className="array-ptr">{ptrLabels.join(',')}</div>
                  )}
                  <div>{String(item)}</div>
                  <div className="array-idx">{idx}</div>
                </div>
              );
            })}
          </div>
        </div>
      );
    }

    case 'map': {
      const activeKeySet = new Set(structure.activeKeys);
      return (
        <div className="stage-card">
          <div className="row-between">
            <strong>{structure.name}</strong>
            <span className="pill">map[{structure.entries.length}]</span>
          </div>
          {structure.entries.length === 0 ? (
            <div style={{ color: 'var(--text-dim)', fontSize: 12, marginTop: 6 }}>
              (empty)
            </div>
          ) : (
            <div className="array-strip">
              {structure.entries.map(([k, v]) => (
                <div
                  key={k}
                  className={`array-cell ${activeKeySet.has(k) ? 'active' : ''}`}
                  style={{ minWidth: 64 }}
                >
                  <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{k}</div>
                  <div style={{ fontFamily: 'var(--font-mono)' }}>→ {v}</div>
                </div>
              ))}
            </div>
          )}
        </div>
      );
    }

    case 'matrix': {
      const activeKeys = new Set(structure.activeCells.map(([r, c]) => `${r}:${c}`));
      const numericVals = structure.rows
        .flat()
        .filter((v): v is number => typeof v === 'number' && Number.isFinite(v));
      const maxVal = numericVals.length > 0 ? Math.max(...numericVals, 1) : 1;
      const colCount = structure.rows[0]?.length ?? 0;

      return (
        <div className="stage-card">
          <div className="row-between">
            <strong>{structure.name}</strong>
            <span className="pill">
              matrix {structure.rows.length}×{colCount}
            </span>
          </div>
          <div style={{ marginTop: 8, display: 'grid', gap: 4, overflowX: 'auto' }}>
            <div style={{ display: 'flex', gap: 4, paddingLeft: 24 }}>
              {Array.from({ length: colCount }, (_, cIdx) => (
                <div
                  key={cIdx}
                  style={{
                    minWidth: 36,
                    textAlign: 'center',
                    fontSize: 10,
                    color: 'var(--text-dim)',
                  }}
                >
                  {cIdx}
                </div>
              ))}
            </div>
            {structure.rows.map((row, rIdx) => (
              <div key={rIdx} style={{ display: 'flex', gap: 4, alignItems: 'center' }}>
                <span
                  style={{
                    width: 20,
                    fontSize: 10,
                    color: 'var(--text-dim)',
                    textAlign: 'right',
                  }}
                >
                  {rIdx}
                </span>
                {row.map((cell, cIdx) => {
                  const isActive = activeKeys.has(`${rIdx}:${cIdx}`);
                  const heatAlpha =
                    typeof cell === 'number' && cell > 0
                      ? Math.min(0.28, (cell / maxVal) * 0.28)
                      : 0;
                  return (
                    <div
                      key={cIdx}
                      className={`array-cell ${isActive ? 'active' : ''}`}
                      style={{
                        minWidth: 36,
                        padding: '6px 8px',
                        backgroundColor:
                          !isActive && heatAlpha > 0
                            ? `rgba(161, 161, 170, ${heatAlpha.toFixed(2)})`
                            : undefined,
                      }}
                    >
                      {String(cell)}
                    </div>
                  );
                })}
              </div>
            ))}
          </div>
        </div>
      );
    }

    case 'graph':
    case 'tree': {
      return (
        <div className="stage-card">
          <div className="row-between" style={{ marginBottom: 8 }}>
            <strong>{structure.name}</strong>
            <div className="row">
              <span className="pill">{structure.kind}</span>
              <button
                type="button"
                className="btn"
                style={{ padding: '3px 8px', fontSize: 11 }}
                onClick={() => setUse3d((prev) => !prev)}
              >
                {use3d ? '2D SVG' : '3D Three.js'}
              </button>
            </div>
          </div>
          {use3d ? (
            <ThreeGraphView
              nodes={structure.nodes}
              edges={structure.edges}
              isTree={structure.kind === 'tree'}
            />
          ) : (
            <SvgGraph
              nodes={structure.nodes}
              edges={structure.edges}
              isTree={structure.kind === 'tree'}
            />
          )}
        </div>
      );
    }

    case 'heap': {
      return (
        <div className="stage-card">
          <div className="row-between" style={{ marginBottom: 8 }}>
            <strong>{structure.name}</strong>
            <span className="pill">heap[{structure.items.length}]</span>
          </div>
          <SvgHeap items={structure.items} activeIndices={structure.activeIndices} />
          <div className="array-strip">
            {structure.items.map((item, idx) => (
              <div
                key={idx}
                className={`array-cell ${structure.activeIndices.includes(idx) ? 'active' : ''}`}
              >
                <div>{String(item)}</div>
                <div className="array-idx">{idx}</div>
              </div>
            ))}
          </div>
        </div>
      );
    }

    case 'linked_list': {
      return (
        <div className="stage-card">
          <div className="row-between">
            <strong>{structure.name}</strong>
            <span className="pill">linked list</span>
          </div>
          <div className="array-strip" style={{ alignItems: 'center' }}>
            {structure.nodes.map((node, idx) => (
              <React.Fragment key={node.id}>
                <div
                  className={`array-cell ${node.state === 'active' ? 'active' : ''}`}
                >
                  <div>{node.label}</div>
                </div>
                {idx < structure.nodes.length - 1 && (
                  <span style={{ color: 'var(--text-dim)' }}>→</span>
                )}
              </React.Fragment>
            ))}
          </div>
        </div>
      );
    }
  }
}
