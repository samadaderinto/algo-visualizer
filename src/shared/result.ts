export type ErrorCode =
  | 'INVALID_INPUT'
  | 'UNSUPPORTED_LANGUAGE'
  | 'TOOLCHAIN_MISSING'
  | 'EXECUTION_TIMEOUT'
  | 'SYNTAX_ERROR'
  | 'RUNTIME_ERROR'
  | 'TRACE_PARSE_ERROR'
  | 'STORAGE_READ_ERROR'
  | 'STORAGE_WRITE_ERROR'
  | 'NOT_FOUND'
  | 'IPC_ERROR';

export interface AppError {
  readonly code: ErrorCode;
  readonly message: string;
  readonly details?: string;
}

export type Result<T, E = AppError> =
  | { readonly ok: true; readonly value: T }
  | { readonly ok: false; readonly error: E };

export function ok<T>(value: T): Result<T, never> {
  return { ok: true, value };
}

export function err<E = AppError>(error: E): Result<never, E> {
  return { ok: false, error };
}

export function makeError(
  code: ErrorCode,
  message: string,
  details?: string,
): AppError {
  if (details !== undefined) {
    return { code, message, details };
  }
  return { code, message };
}

export function assertNever(value: never): never {
  throw new Error(`Unhandled discriminated union member: ${JSON.stringify(value)}`);
}
