import React, { useLayoutEffect, useRef, useState } from 'react';

interface TraceCodeEditorProps {
  readonly code: string;
  readonly activeLine: number | null;
  readonly breakpoints: ReadonlySet<number>;
  readonly onChange: (code: string) => void;
  readonly onToggleBreakpoint: (line: number) => void;
}

const LINE_HEIGHT: number = 18;
const TOP_PADDING: number = 8;

export function TraceCodeEditor({ code, activeLine, breakpoints, onChange, onToggleBreakpoint }: TraceCodeEditorProps): React.JSX.Element {
  const editorRef = useRef<HTMLTextAreaElement | null>(null);
  const [scrollTop, setScrollTop] = useState<number>(0);
  const lines: readonly string[] = code.split('\n');
  const tracedLine: number | null = activeLine !== null && activeLine >= 1 && activeLine <= lines.length ? activeLine : null;

  useLayoutEffect((): void => {
    const editor: HTMLTextAreaElement | null = editorRef.current;
    if (tracedLine === null || !editor || document.activeElement === editor) return;
    const top: number = TOP_PADDING + (tracedLine - 1) * LINE_HEIGHT;
    if (top < editor.scrollTop) editor.scrollTop = top - TOP_PADDING;
    else if (top + LINE_HEIGHT > editor.scrollTop + editor.clientHeight) {
      editor.scrollTop = top + LINE_HEIGHT - editor.clientHeight + TOP_PADDING;
    }
    setScrollTop(editor.scrollTop);
  }, [tracedLine]);

  return (
    <div>
      <div className="row-between">
        <label className="field-label" htmlFor="vis-code">LeetCode Solution Code (Class or Function)</label>
        {tracedLine !== null && <span className="pill" data-testid="active-code-line">line {tracedLine}</span>}
      </div>
      <div className="trace-code-editor" data-testid="code-trace-editor">
        <div className="trace-editor-gutter" aria-label="Code line breakpoints">
          <div style={{ transform: `translateY(-${scrollTop}px)` }}>
            {lines.map((_line: string, index: number): React.JSX.Element => {
              const number: number = index + 1;
              const marked: boolean = breakpoints.has(number);
              return (
                <button key={number} type="button" tabIndex={-1}
                  aria-label={`Toggle breakpoint at line ${number}`} aria-pressed={marked}
                  data-active={tracedLine === number}
                  onClick={(): void => onToggleBreakpoint(number)}>
                  {marked ? '●' : number}
                </button>
              );
            })}
          </div>
        </div>
        <div className="trace-editor-source">
          {tracedLine !== null && <div className="trace-editor-highlight" aria-hidden="true"
            style={{ top: TOP_PADDING + (tracedLine - 1) * LINE_HEIGHT - scrollTop }} />}
          <textarea
            id="vis-code"
            ref={editorRef}
            className="textarea code-editor"
            wrap="off"
            value={code}
            onScroll={(event: React.UIEvent<HTMLTextAreaElement>): void => setScrollTop(event.currentTarget.scrollTop)}
            onChange={(event: React.ChangeEvent<HTMLTextAreaElement>): void => onChange(event.target.value)}
          />
        </div>
      </div>
    </div>
  );
}
