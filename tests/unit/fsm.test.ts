import { describe, expect, it } from 'vitest';
import {
  transitionDryRun,
  transitionPersistence,
  transitionPlayback,
  type DryRunState,
  type PersistenceState,
  type PlaybackState,
} from '@shared/fsm';
import { makeError } from '@shared/result';
import type { DryRunRequest, ExecutionTrace } from '@shared/types';

const SAMPLE_REQ: DryRunRequest = {
  language: 'python',
  code: 'def f(): return 1',
  testCaseInput: '',
  constraints: '',
};

const SAMPLE_TRACE: ExecutionTrace = {
  language: 'python',
  entryPoint: 'f',
  steps: [
    {
      stepIndex: 0,
      line: 1,
      event: 'call',
      functionName: 'f',
      locals: {},
      structures: [],
      stdout: '',
      note: 'start',
    },
  ],
  returnValue: '1',
  stdout: '',
  durationMs: 2,
  truncated: false,
};

describe('transitionDryRun FSM', () => {
  it('follows idle -> parsing_inputs -> running -> ready', () => {
    let state: DryRunState = { kind: 'idle' };
    state = transitionDryRun(state, { type: 'SUBMIT', request: SAMPLE_REQ });
    expect(state.kind).toBe('parsing_inputs');

    state = transitionDryRun(state, { type: 'INPUTS_VALIDATED', startedAtMs: 100 });
    expect(state.kind).toBe('running');

    state = transitionDryRun(state, { type: 'SUCCEEDED', trace: SAMPLE_TRACE });
    expect(state.kind).toBe('ready');
  });

  it('ignores SUCCEEDED when idle (no implicit state jump)', () => {
    const initial: DryRunState = { kind: 'idle' };
    const next = transitionDryRun(initial, { type: 'SUCCEEDED', trace: SAMPLE_TRACE });
    expect(next).toEqual(initial);
  });

  it('transitions to error on FAILED from running and resets cleanly', () => {
    let state: DryRunState = { kind: 'running', request: SAMPLE_REQ, startedAtMs: 100 };
    state = transitionDryRun(state, {
      type: 'FAILED',
      error: makeError('RUNTIME_ERROR', 'boom'),
    });
    expect(state.kind).toBe('error');

    state = transitionDryRun(state, { type: 'RESET' });
    expect(state.kind).toBe('idle');
  });
});

describe('transitionPlayback FSM', () => {
  it('completes a playing trace on final seek and preserves speed on replay', (): void => {
    const playing: PlaybackState = { kind: 'playing', stepIndex: 1, totalSteps: 8, speedMs: 250 };
    const end: PlaybackState = transitionPlayback(playing, { type: 'SEEK', stepIndex: 7 });
    expect(end).toEqual({ ...playing, kind: 'completed', stepIndex: 7 });
    expect(transitionPlayback(end, { type: 'PLAY' })).toEqual({ ...playing, stepIndex: 0 });
  });

  it('loads trace, plays, ticks to completed, and seeks', () => {
    let state: PlaybackState = { kind: 'empty' };
    state = transitionPlayback(state, { type: 'LOAD_TRACE', totalSteps: 3 });
    expect(state.kind).toBe('stopped');

    state = transitionPlayback(state, { type: 'PLAY' });
    expect(state.kind).toBe('playing');

    state = transitionPlayback(state, { type: 'TICK' });
    expect(state.kind).toBe('playing');
    if (state.kind === 'playing') {
      expect(state.stepIndex).toBe(1);
    }

    state = transitionPlayback(state, { type: 'TICK' });
    expect(state.kind).toBe('completed');
    if (state.kind === 'completed') {
      expect(state.stepIndex).toBe(2);
    }

    state = transitionPlayback(state, { type: 'SEEK', stepIndex: 0 });
    expect(state.kind).toBe('stopped');
  });
});

describe('transitionPersistence FSM', () => {
  it('tracks clean -> dirty -> saving -> saved', () => {
    let state: PersistenceState = { kind: 'clean', activeId: null };
    state = transitionPersistence(state, { type: 'MARK_DIRTY' });
    expect(state.kind).toBe('dirty');

    state = transitionPersistence(state, { type: 'SAVE_START' });
    expect(state.kind).toBe('saving');

    state = transitionPersistence(state, {
      type: 'SAVE_SUCCESS',
      id: 'vis-1',
      savedAtIso: '2026-11-29T00:00:00.000Z',
    });
    expect(state.kind).toBe('saved');
  });
});

it('keeps playback indices integral and ignores non-finite speed changes', (): void => {
  const state = transitionPlayback({ kind: 'empty' }, { type: 'LOAD_TRACE', totalSteps: 4, speedMs: Infinity });
  expect(state).toMatchObject({ kind: 'stopped', speedMs: 650 });
  expect(transitionPlayback(state, { type: 'SEEK', stepIndex: 1.5 })).toMatchObject({ stepIndex: 1 });
  expect(transitionPlayback(state, { type: 'SET_SPEED', speedMs: NaN })).toBe(state);
});
