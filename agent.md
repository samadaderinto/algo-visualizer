# agent.md — Engineering & Architecture Guidelines

This repository is a 100% local, open-source macOS desktop **LeetCode Algorithm Visualizer & Dry-Runner**.
All contributors and coding agents MUST follow the rules below.

---

## 1. Core Principles

- **100% Local, Zero Auth, Zero Telemetry**: No remote APIs, no authentication, no cloud sync, no analytics. Everything runs locally on the user's machine.
- **Minimalist Monochrome UI**: Neutral grayscale palette (`#0B0B0C` / `#FFFFFF` surfaces, subtle hairline borders, high-contrast typography, single muted accent for active pointers/highlights). Avoid rainbow/saturated UI clutter.
- **KISS (Keep It Simple, Stupid)**: Prefer simple, composable modules over clever abstractions. Only add complexity when a concrete requirement demands it.
- **DRY (Don't Repeat Yourself)**:
  - All built-in algorithm presets and user-pasted dry-runs MUST emit the same canonical `ExecutionTrace` / `TraceStep` model.
  - All language runners MUST implement the single `LanguageAdapter` interface and share common process-execution, timeout, and output-parsing utilities.
  - Shared UI primitives (panels, controls, badges, error banners) live in `src/renderer/components/ui/`.

---

## 2. Explicit Typing Policy

- TypeScript MUST run with `"strict": true`, `"noUncheckedIndexedAccess": true`, `"noImplicitReturns": true`, and `"noFallthroughCasesInSwitch": true`.
- **`any` is forbidden.** Use `unknown` at untrusted boundaries and narrow with explicit type guards.
- **Explicit types everywhere**:
  - All exported functions and module-level functions MUST have explicit parameter types and explicit return types.
  - All configuration objects, constants, and state schemas MUST have explicit type annotations.
  - Use discriminated unions (`type Foo = { kind: 'a'; ... } | { kind: 'b'; ... }`) instead of optional-field bags.

---

## 3. No Implicit State Machines

Implicit state machines (e.g., combinations of `isLoading`, `isPlaying`, `hasError`, `isEditing`, `isSaved`) are **strictly forbidden**.

Every stateful workflow MUST be modeled as an **explicit finite state machine (FSM)**:
1. Define a discriminated-union `State` type with a `kind` tag.
2. Define a discriminated-union `Event` type with a `type` tag.
3. Implement a pure `transition(state: State, event: Event): State` function with an exhaustive `switch (state.kind)` and `assertNever(state)` default branch.
4. Illegal `(state, event)` combinations MUST either return the current `state` unchanged (documented no-op) or transition to an explicit `error` state—never mutate partial flags.

Required FSMs in this codebase:
- **Dry-Run Lifecycle FSM** (`idle` -> `parsing_inputs` -> `running` -> `ready` | `error`)
- **Playback Controller FSM** (`stopped` -> `playing` <-> `paused` -> `completed`)
- **Persistence / Save FSM** (`clean` -> `dirty` -> `saving` -> `saved` | `save_error`)

---

## 4. Error Handling

- Use a typed `Result<T, AppError>` discriminated union (`{ ok: true; value: T } | { ok: false; error: AppError }`) for all fallible operations:
  - Input/constraint parsing
  - Language toolchain detection & subprocess execution
  - Trace JSON parsing & validation
  - Local disk storage read/write
  - Electron IPC handlers
- Every `AppError` MUST carry a machine-readable `code`, a human-readable `message`, and optional `details`.
- Never swallow errors with empty `catch` blocks. Always surface actionable errors to the caller/UI.

---

## 5. Testing Hierarchy (Mandatory)

All changes MUST be verified bottom-up following this 3-tier testing hierarchy:

1. **Unit Tests (`tests/unit/`)** — Fast, isolated, deterministic (`vitest`):
   - Explicit FSM `transition()` functions (valid transitions, invalid transitions, exhaustive coverage).
   - Input/constraint parsers and data-structure inference (arrays, linked lists, trees, graphs, heaps, matrices).
   - Trace normalization and built-in algorithm preset generators (BFS, DFS, KMP, LIS, Heap).
   - Storage serialization/deserialization and validation.
2. **Integration Tests (`tests/integration/`)** — Real local runtime & filesystem (`vitest`):
   - Language adapters executing real LeetCode-style functions/classes (Python, JavaScript/TypeScript, and available local compilers like C++/Java/Go) and producing valid `ExecutionTrace` objects.
   - Timeout, syntax error, and runtime error handling.
   - Local storage repository reading/writing `.json` visualization records in a temp directory.
3. **End-to-End (E2E) Tests (`tests/e2e/`)** — Real desktop app UI (`playwright` + Electron):
   - Launch the built Electron app.
   - Verify Home page renders built-in algorithm presets (BFS, DFS, KMP, LIS, Heap) and steps through playback.
   - Verify Create / Dry-Run flow: paste code, enter test case & constraints, run dry-run, inspect visualization, save visualization, reload app, and reopen saved visualization from local storage.

**Verification Gate**: Do not mark a task complete until Unit -> Integration -> E2E tests pass after the final edit.

---

## 6. Project Structure

```text
src/
  shared/           # Pure types, FSMs, Result<T,E>, trace schema, built-in presets
  main/             # Electron main process, IPC handlers, local storage, language runners
  preload/          # Typed contextBridge API exposed to renderer
  renderer/         # Minimalist React UI, 2D SVG/Canvas visualizers, optional 3D Three.js view
tests/
  unit/
  integration/
  e2e/
```

## Bug audits

When asked to audit this app, find and fix reproducible bugs. Add regression tests for the affected workflows and run the verification checks required above. Report what was fixed and any findings that remain unverified.

---

## 7. Pushing to GitHub & Rebuilding Apps

Whenever pushing changes to GitHub, ALWAYS run the full verification and cross-platform build workflow first:

1. **Verify Code & Tests**:
   ```bash
   npm run typecheck && npm run test:unit && npm run test:integration && npm run test:e2e
   ```
2. **Rebuild Desktop Apps (macOS, Linux, Windows)**:
   ```bash
   npm run install:mac
   npm run pack:linux
   npm run pack:win
   ```
   (And update `release/Algo Visualizer-arm64.zip` from `release/mac-arm64/Algo Visualizer.app` if distributing the zipped `.app`.)
3. **Commit & Push**:
   - Stage only tracked/intended project files (never commit `node_modules/`, `dist/`, `dist-electron/`, `release/`, or scratch files).
   - Commit with a clear summary and push to `origin main` (`git push origin main`).
   - If `gh` CLI is configured and a release tag exists, upload the rebuilt macOS, Linux, and Windows artifacts to the GitHub Release.
