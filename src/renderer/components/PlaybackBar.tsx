import React, { useState } from 'react';
import { ChevronLast, FastForward, Pause, Play, RotateCcw, SkipBack, SkipForward } from 'lucide-react';
import { DEFAULT_SPEED_MS, type PlaybackEvent, type PlaybackState } from '@shared/fsm';

interface PlaybackBarProps {
  readonly state: PlaybackState;
  readonly dispatch: (event: PlaybackEvent) => void;
  readonly hasBreakpoints?: boolean;
  readonly onJumpNextBreakpoint?: () => void;
  readonly onJumpQuery?: (query: string) => void;
}

export function PlaybackBar({
  state,
  dispatch,
  hasBreakpoints = false,
  onJumpNextBreakpoint,
  onJumpQuery,
}: PlaybackBarProps): React.JSX.Element {
  const [jumpQuery, setJumpQuery] = useState<string>('');
  if (state.kind === 'empty') {
    return (
      <div className="playback-bar">
        <span style={{ color: 'var(--text-dim)', fontSize: 12 }}>
          No execution trace loaded.
        </span>
      </div>
    );
  }

  const isPlaying: boolean = state.kind === 'playing';
  const speedMultiplier: number = Math.round(DEFAULT_SPEED_MS / state.speedMs * 4) / 4;
  const speedLabel: string = `${speedMultiplier}×`;

  return (
    <div className="playback-bar" data-testid="playback-bar">
      <button
        type="button"
        className="btn"
        aria-label="Reset playback"
        onClick={() => dispatch({ type: 'SEEK', stepIndex: 0 })}
      >
        <RotateCcw size={13} />
      </button>

      <button
        type="button"
        className="btn"
        aria-label="Step backward"
        disabled={state.stepIndex <= 0}
        onClick={() => dispatch({ type: 'STEP_BACKWARD' })}
      >
        <SkipBack size={13} />
      </button>

      <button
        type="button"
        className="btn btn-primary playback-toggle"
        aria-label={isPlaying ? 'Pause' : 'Play'}
        onClick={() => dispatch({ type: isPlaying ? 'PAUSE' : 'PLAY' })}
      >
        {isPlaying ? <Pause size={13} /> : <Play size={13} />}
        <span>{isPlaying ? 'Pause' : 'Play'}</span>
      </button>

      <button
        type="button"
        className="btn"
        aria-label="Step forward"
        disabled={state.stepIndex >= state.totalSteps - 1}
        onClick={() => dispatch({ type: 'STEP_FORWARD' })}
      >
        <SkipForward size={13} />
      </button>

      <button
        type="button"
        className="btn"
        title="Jump to last step"
        aria-label="Jump to last step"
        disabled={state.stepIndex >= state.totalSteps - 1}
        onClick={(): void => dispatch({ type: 'SEEK', stepIndex: state.totalSteps - 1 })}
      >
        <ChevronLast size={13} />
      </button>

      {hasBreakpoints && onJumpNextBreakpoint !== undefined && (
        <button
          type="button"
          className="btn"
          title="Jump to next breakpoint"
          onClick={onJumpNextBreakpoint}
        >
          <FastForward size={13} />
          <span>BP</span>
        </button>
      )}

      {onJumpQuery !== undefined && (
        <input
          className="input"
          style={{ width: 130, padding: '4px 7px', fontSize: 11.5 }}
          placeholder="Jump: i == 3"
          aria-label="Jump to variable condition"
          value={jumpQuery}
          onChange={(e) => setJumpQuery(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && jumpQuery.trim().length > 0) {
              onJumpQuery(jumpQuery.trim());
            }
          }}
        />
      )}

      <input
        type="range"
        className="playback-slider"
        aria-label="Step scrubber"
        min={0}
        max={Math.max(0, state.totalSteps - 1)}
        value={state.stepIndex}
        onChange={(e) => dispatch({ type: 'SEEK', stepIndex: Number(e.target.value) })}
      />

      <span className="pill playback-step-count" data-testid="step-counter" style={{ inlineSize: `${10 + 2 * String(state.totalSteps).length}ch` }}>
        Step {state.stepIndex + 1} / {state.totalSteps}
      </span>

      <label className="playback-speed">
        <input
          type="range"
          aria-label="Playback speed"
          aria-valuetext={speedLabel}
          min={0.25}
          max={4}
          step={0.25}
          value={speedMultiplier}
          onChange={(event: React.ChangeEvent<HTMLInputElement>): void => {
            dispatch({ type: 'SET_SPEED', speedMs: Math.round(DEFAULT_SPEED_MS / event.target.valueAsNumber) });
          }}
        />
        <span className="pill playback-speed-value">{speedLabel}</span>
      </label>
    </div>
  );
}
