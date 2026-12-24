import { assertNever, type AppError } from './result';
import type { DryRunRequest, ExecutionTrace } from './types';

/* -------------------------------------------------------------------------- */
/* 1. Dry-Run Lifecycle FSM                                                   */
/* -------------------------------------------------------------------------- */

export type DryRunState =
  | { readonly kind: 'idle' }
  | { readonly kind: 'parsing_inputs'; readonly request: DryRunRequest }
  | { readonly kind: 'running'; readonly request: DryRunRequest; readonly startedAtMs: number }
  | { readonly kind: 'ready'; readonly request: DryRunRequest; readonly trace: ExecutionTrace }
  | { readonly kind: 'error'; readonly request: DryRunRequest | null; readonly error: AppError };

export type DryRunEvent =
  | { readonly type: 'SUBMIT'; readonly request: DryRunRequest }
  | { readonly type: 'INPUTS_VALIDATED'; readonly startedAtMs: number }
  | { readonly type: 'SUCCEEDED'; readonly trace: ExecutionTrace }
  | { readonly type: 'FAILED'; readonly error: AppError }
  | { readonly type: 'RESET' };

export function transitionDryRun(state: DryRunState, event: DryRunEvent): DryRunState {
  if (event.type === 'RESET') {
    return { kind: 'idle' };
  }

  switch (state.kind) {
    case 'idle':
    case 'ready':
    case 'error': {
      if (event.type === 'SUBMIT') {
        return { kind: 'parsing_inputs', request: event.request };
      }
      return state;
    }
    case 'parsing_inputs': {
      if (event.type === 'INPUTS_VALIDATED') {
        return { kind: 'running', request: state.request, startedAtMs: event.startedAtMs };
      }
      if (event.type === 'FAILED') {
        return { kind: 'error', request: state.request, error: event.error };
      }
      return state;
    }
    case 'running': {
      if (event.type === 'SUCCEEDED') {
        return { kind: 'ready', request: state.request, trace: event.trace };
      }
      if (event.type === 'FAILED') {
        return { kind: 'error', request: state.request, error: event.error };
      }
      return state;
    }
    default:
      return assertNever(state);
  }
}

/* -------------------------------------------------------------------------- */
/* 2. Playback Controller FSM                                                 */
/* -------------------------------------------------------------------------- */

export type PlaybackState =
  | { readonly kind: 'empty' }
  | { readonly kind: 'stopped'; readonly totalSteps: number; readonly stepIndex: number; readonly speedMs: number }
  | { readonly kind: 'playing'; readonly totalSteps: number; readonly stepIndex: number; readonly speedMs: number }
  | { readonly kind: 'paused'; readonly totalSteps: number; readonly stepIndex: number; readonly speedMs: number }
  | { readonly kind: 'completed'; readonly totalSteps: number; readonly stepIndex: number; readonly speedMs: number };

export type PlaybackEvent =
  | { readonly type: 'LOAD_TRACE'; readonly totalSteps: number; readonly speedMs?: number }
  | { readonly type: 'CLEAR' }
  | { readonly type: 'PLAY' }
  | { readonly type: 'PAUSE' }
  | { readonly type: 'TICK' }
  | { readonly type: 'STEP_FORWARD' }
  | { readonly type: 'STEP_BACKWARD' }
  | { readonly type: 'SEEK'; readonly stepIndex: number }
  | { readonly type: 'SET_SPEED'; readonly speedMs: number };

export const DEFAULT_SPEED_MS: number = 650;

function clampStep(index: number, totalSteps: number): number {
  if (totalSteps <= 0 || !Number.isFinite(index)) return 0;
  return Math.max(0, Math.min(Math.trunc(index), totalSteps - 1));
}

export function transitionPlayback(state: PlaybackState, event: PlaybackEvent): PlaybackState {
  if (event.type === 'CLEAR') {
    return { kind: 'empty' };
  }

  if (event.type === 'LOAD_TRACE') {
    if (!Number.isSafeInteger(event.totalSteps) || event.totalSteps <= 0) {
      return { kind: 'empty' };
    }
    const previousSpeed: number = state.kind === 'empty' ? DEFAULT_SPEED_MS : state.speedMs;
    const speedMs: number = event.speedMs !== undefined && Number.isFinite(event.speedMs)
      ? Math.max(80, Math.min(event.speedMs, 4000)) : previousSpeed;
    return {
      kind: 'stopped',
      totalSteps: event.totalSteps,
      stepIndex: 0,
      speedMs,
    };
  }

  switch (state.kind) {
    case 'empty':
      return state;

    case 'stopped':
    case 'paused':
    case 'completed': {
      switch (event.type) {
        case 'PLAY': {
          const startIndex: number = state.kind === 'completed' ? 0 : state.stepIndex;
          if (state.totalSteps <= 1) {
            return {
              kind: 'completed',
              totalSteps: state.totalSteps,
              stepIndex: 0,
              speedMs: state.speedMs,
            };
          }
          return {
            kind: 'playing',
            totalSteps: state.totalSteps,
            stepIndex: startIndex,
            speedMs: state.speedMs,
          };
        }
        case 'STEP_FORWARD': {
          const next: number = clampStep(state.stepIndex + 1, state.totalSteps);
          return {
            kind: next >= state.totalSteps - 1 ? 'completed' : 'paused',
            totalSteps: state.totalSteps,
            stepIndex: next,
            speedMs: state.speedMs,
          };
        }
        case 'STEP_BACKWARD': {
          const prev: number = clampStep(state.stepIndex - 1, state.totalSteps);
          return {
            kind: prev === 0 ? 'stopped' : 'paused',
            totalSteps: state.totalSteps,
            stepIndex: prev,
            speedMs: state.speedMs,
          };
        }
        case 'SEEK': {
          const target: number = clampStep(event.stepIndex, state.totalSteps);
          const nextKind: PlaybackState['kind'] =
            target >= state.totalSteps - 1 ? 'completed' : target === 0 ? 'stopped' : 'paused';
          return {
            kind: nextKind,
            totalSteps: state.totalSteps,
            stepIndex: target,
            speedMs: state.speedMs,
          };
        }
        case 'SET_SPEED':
          return Number.isFinite(event.speedMs)
            ? { ...state, speedMs: Math.max(80, Math.min(event.speedMs, 4000)) } : state;
        case 'PAUSE':
        case 'TICK':
          return state;
        default:
          return assertNever(event);
      }
    }

    case 'playing': {
      switch (event.type) {
        case 'PAUSE':
          return {
            kind: 'paused',
            totalSteps: state.totalSteps,
            stepIndex: state.stepIndex,
            speedMs: state.speedMs,
          };
        case 'TICK':
        case 'STEP_FORWARD': {
          const next: number = state.stepIndex + 1;
          if (next >= state.totalSteps - 1) {
            return {
              kind: 'completed',
              totalSteps: state.totalSteps,
              stepIndex: Math.max(0, state.totalSteps - 1),
              speedMs: state.speedMs,
            };
          }
          return {
            kind: 'playing',
            totalSteps: state.totalSteps,
            stepIndex: next,
            speedMs: state.speedMs,
          };
        }
        case 'STEP_BACKWARD': {
          const prev: number = clampStep(state.stepIndex - 1, state.totalSteps);
          return {
            kind: 'paused',
            totalSteps: state.totalSteps,
            stepIndex: prev,
            speedMs: state.speedMs,
          };
        }
        case 'SEEK': {
          const target: number = clampStep(event.stepIndex, state.totalSteps);
          return {
            kind: target >= state.totalSteps - 1 ? 'completed' : 'paused',
            totalSteps: state.totalSteps,
            stepIndex: target,
            speedMs: state.speedMs,
          };
        }
        case 'SET_SPEED':
          return Number.isFinite(event.speedMs)
            ? { ...state, speedMs: Math.max(80, Math.min(event.speedMs, 4000)) } : state;
        case 'PLAY':
          return state;
        default:
          return assertNever(event);
      }
    }

    default:
      return assertNever(state);
  }
}

/* -------------------------------------------------------------------------- */
/* 3. Persistence / Save FSM                                                  */
/* -------------------------------------------------------------------------- */

export type PersistenceState =
  | { readonly kind: 'clean'; readonly activeId: string | null }
  | { readonly kind: 'dirty'; readonly activeId: string | null }
  | { readonly kind: 'saving'; readonly activeId: string | null }
  | { readonly kind: 'saved'; readonly activeId: string; readonly savedAtIso: string }
  | { readonly kind: 'save_error'; readonly activeId: string | null; readonly error: AppError };

export type PersistenceEvent =
  | { readonly type: 'MARK_DIRTY' }
  | { readonly type: 'LOAD_SAVED'; readonly id: string }
  | { readonly type: 'NEW_DRAFT' }
  | { readonly type: 'SAVE_START' }
  | { readonly type: 'SAVE_SUCCESS'; readonly id: string; readonly savedAtIso: string }
  | { readonly type: 'SAVE_FAILED'; readonly error: AppError };

export function transitionPersistence(
  state: PersistenceState,
  event: PersistenceEvent,
): PersistenceState {
  if (event.type === 'NEW_DRAFT') {
    return { kind: 'clean', activeId: null };
  }
  if (event.type === 'LOAD_SAVED') {
    return { kind: 'clean', activeId: event.id };
  }

  switch (state.kind) {
    case 'clean':
    case 'saved':
    case 'save_error': {
      if (event.type === 'MARK_DIRTY') {
        return { kind: 'dirty', activeId: state.activeId };
      }
      if (event.type === 'SAVE_START') {
        return { kind: 'saving', activeId: state.activeId };
      }
      return state;
    }
    case 'dirty': {
      if (event.type === 'SAVE_START') {
        return { kind: 'saving', activeId: state.activeId };
      }
      return state;
    }
    case 'saving': {
      if (event.type === 'SAVE_SUCCESS') {
        return { kind: 'saved', activeId: event.id, savedAtIso: event.savedAtIso };
      }
      if (event.type === 'SAVE_FAILED') {
        return { kind: 'save_error', activeId: state.activeId, error: event.error };
      }
      return state;
    }
    default:
      return assertNever(state);
  }
}
