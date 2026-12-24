import React, { useEffect, useRef } from 'react';

interface CodeTraceViewerProps {
  readonly code: string;
  readonly activeLine: number | null;
  readonly title?: string;
  readonly breakpoints?: ReadonlySet<number>;
  readonly onToggleBreakpoint?: (line: number) => void;
}

export function CodeTraceViewer({
  code,
  activeLine,
  title = 'Code Execution',
  breakpoints,
  onToggleBreakpoint,
}: CodeTraceViewerProps): React.JSX.Element {
  const activeRowRef = useRef<HTMLDivElement | null>(null);
  const lines: readonly string[] = code.split('\n');

  useEffect(() => {
    if (activeRowRef.current !== null && typeof activeRowRef.current.scrollIntoView === 'function') {
      activeRowRef.current.scrollIntoView({
        block: 'nearest',
        behavior: 'smooth',
      });
    }
  }, [activeLine]);

  return (
    <div className="stage-card" style={{ padding: 0, overflow: 'hidden' }}>
      <div
        className="row-between"
        style={{
          padding: '8px 12px',
          borderBottom: '1px solid var(--border)',
        }}
      >
        <span className="section-label" style={{ margin: 0 }}>
          {title}
        </span>
        {activeLine !== null && (
          <span className="pill" data-testid="active-code-line">
            line {activeLine}
          </span>
        )}
      </div>

      <div className="code-trace-scroll" data-testid="code-trace-viewer">
        {lines.map((lineText, idx) => {
          const lineNumber: number = idx + 1;
          const isActive: boolean = activeLine === lineNumber;
          const hasBp: boolean = breakpoints?.has(lineNumber) ?? false;
          return (
            <div
              key={lineNumber}
              ref={isActive ? activeRowRef : null}
              className={`code-trace-line ${isActive ? 'active' : ''}`}
              data-active={isActive ? 'true' : 'false'}
            >
              <button
                type="button"
                className="code-trace-gutter"
                style={{
                  background: 'transparent',
                  border: 'none',
                  padding: 0,
                  textAlign: 'left',
                  cursor: onToggleBreakpoint !== undefined ? 'pointer' : 'default',
                }}
                title={
                  onToggleBreakpoint !== undefined
                    ? `Toggle breakpoint at line ${lineNumber}`
                    : undefined
                }
                onClick={() => onToggleBreakpoint?.(lineNumber)}
              >
                {hasBp ? '●' : isActive ? '▶' : lineNumber}
              </button>
              <span className="code-trace-text">
                {lineText.length > 0 ? lineText : ' '}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
