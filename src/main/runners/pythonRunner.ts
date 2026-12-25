import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { err, makeError, ok, type Result } from '@shared/result';
import {
  inferVisualStructures,
  type ParsedTestInputs,
} from '@shared/structureInference';
import { formatTraceValue } from '@shared/valueFormatter';
import type {
  DryRunRequest,
  ExecutionTrace,
  LanguageCapability,
  TraceStep,
} from '@shared/types';
import { detectBinary, runProcess, type LanguageAdapter } from './base';

interface RawPythonStep {
  readonly line: number;
  readonly event: 'call' | 'line' | 'return';
  readonly func: string;
  readonly callStack?: readonly string[];
  readonly locals: Record<string, unknown>;
  readonly stdout: string;
}

interface RawPythonPayload {
  readonly ok: boolean;
  readonly entryPoint?: string;
  readonly returnValue?: unknown;
  readonly steps?: RawPythonStep[];
  readonly stdout?: string;
  readonly truncated?: boolean;
  readonly errorType?: string;
  readonly errorMessage?: string;
}

const PYTHON_HARNESS = `
import io
import json
import sys
import typing
import contextlib
import inspect

MAX_STEPS = 350

class _DefaultTreeNode:
    def __init__(self, val=0, left=None, right=None):
        self.val = val
        self.left = left
        self.right = right

class _DefaultListNode:
    def __init__(self, val=0, next=None):
        self.val = val
        self.next = next

def _build_tree(arr, TreeCls):
    if not isinstance(arr, list) or not arr or arr[0] is None:
        return None
    root = TreeCls(arr[0])
    q = [root]
    i = 1
    while q and i < len(arr):
        node = q.pop(0)
        if i < len(arr) and arr[i] is not None:
            node.left = TreeCls(arr[i])
            q.append(node.left)
        i += 1
        if i < len(arr) and arr[i] is not None:
            node.right = TreeCls(arr[i])
            q.append(node.right)
        i += 1
    return root

def _build_list(arr, ListCls):
    if not isinstance(arr, list) or not arr:
        return None
    dummy = ListCls(0)
    cur = dummy
    for x in arr:
        cur.next = ListCls(x)
        cur = cur.next
    return dummy.next

def _safe_json(val, depth=0):
    if depth > 4:
        return repr(val)
    if val is None or isinstance(val, (bool, int, float, str)):
        return val
    if hasattr(val, "val") and (hasattr(val, "left") or hasattr(val, "right")):
        return {
            "__type": "TreeNode",
            "val": val.val,
            "left": _safe_json(getattr(val, "left", None), depth + 1),
            "right": _safe_json(getattr(val, "right", None), depth + 1),
        }
    if hasattr(val, "val") and hasattr(val, "next"):
        nodes = []
        cur = val
        seen_ids = set()
        while cur is not None and len(nodes) < 30:
            if id(cur) in seen_ids:
                break
            seen_ids.add(id(cur))
            nodes.append(cur.val)
            cur = getattr(cur, "next", None)
        return {"__type": "ListNode", "nodes": nodes}
    if isinstance(val, (list, tuple)):
        return [_safe_json(x, depth + 1) for x in val[:60]]
    if isinstance(val, set):
        return [_safe_json(x, depth + 1) for x in list(val)[:60]]
    if isinstance(val, dict):
        out = {}
        for idx, (k, v) in enumerate(val.items()):
            if idx >= 40:
                break
            out[str(k)] = _safe_json(v, depth + 1)
        return out
    return repr(val)

# LeetCode-style stubs annotate with typing names (e.g. nums: List[int]). Those
# annotations are evaluated when the class or function is defined, so the names
# have to exist in the namespace before the user's code runs.
TYPING_NAMES = (
    "Any", "Callable", "Counter", "DefaultDict", "Deque", "Dict", "FrozenSet",
    "Iterable", "Iterator", "List", "Mapping", "Optional", "Sequence", "Set",
    "Tuple", "Type", "Union",
)

def _typing_namespace():
    seeded = {}
    for name in TYPING_NAMES:
        value = getattr(typing, name, None)
        if value is not None:
            seeded[name] = value
    return seeded

def _entry_param_names(fn):
    try:
        return list(inspect.signature(fn).parameters.keys())
    except (TypeError, ValueError):
        return []

def _entry_source_line(fn):
    underlying = getattr(fn, "__func__", fn)
    code = getattr(underlying, "__code__", None)
    return code.co_firstlineno if code is not None else 0

def _pick_entry(candidates, input_spec):
    """Pick the method or function that best matches the supplied test case.

    inspect.getmembers() sorts names alphabetically, so a class with a helper()
    next to twoSum() used to run helper() and silently show the wrong result.
    Prefer the candidate whose parameters fit the test case, then fall back to
    the order the candidates are defined in the user's code.
    """
    if not candidates:
        return None
    if len(candidates) == 1:
        return candidates[0][0]

    ordered = sorted(candidates, key=lambda pair: _entry_source_line(pair[1]))
    signatures = {name: _entry_param_names(fn) for name, fn in ordered}
    args = input_spec.get("args") or []

    if input_spec.get("kind") == "named":
        provided = set(args.keys())
        if provided:
            for name, _fn in ordered:
                if provided.issubset(signatures[name]):
                    return name
        return ordered[0][0]

    for name, _fn in ordered:
        if len(signatures[name]) == len(args):
            return name
    return ordered[0][0]

def main():
    with open(sys.argv[1], "r", encoding="utf-8") as f:
        user_code = f.read()
    with open(sys.argv[2], "r", encoding="utf-8") as f:
        input_spec = json.load(f)
    structure_hint = sys.argv[3] if len(sys.argv) > 3 else "auto"

    ns = {"TreeNode": _DefaultTreeNode, "ListNode": _DefaultListNode}
    ns.update(_typing_namespace())
    try:
        compiled = compile(user_code, "<solution>", "exec")
        exec(compiled, ns)
    except SyntaxError as exc:
        print(json.dumps({
            "ok": False,
            "errorType": "SYNTAX_ERROR",
            "errorMessage": f"SyntaxError at line {exc.lineno}: {exc.msg}"
        }))
        return
    except Exception as exc:
        print(json.dumps({
            "ok": False,
            "errorType": "RUNTIME_ERROR",
            "errorMessage": f"{type(exc).__name__}: {exc}"
        }))
        return

    target_fn = None
    entry_name = ""

    if "Solution" in ns and inspect.isclass(ns["Solution"]):
        sol = ns["Solution"]()
        methods = [
            (name, getattr(sol, name))
            for name, member in inspect.getmembers(sol, predicate=inspect.ismethod)
            if not name.startswith("_")
        ]
        chosen = _pick_entry(methods, input_spec)
        if chosen is not None:
            entry_name = f"Solution.{chosen}"
            target_fn = getattr(sol, chosen)

    if target_fn is None:
        funcs = [
            (name, member) for name, member in ns.items()
            if inspect.isfunction(member) and not name.startswith("_")
        ]
        chosen = _pick_entry(funcs, input_spec)
        if chosen is not None:
            entry_name = chosen
            target_fn = ns[chosen]

    if target_fn is None:
        print(json.dumps({
            "ok": False,
            "errorType": "INVALID_INPUT",
            "errorMessage": "No Solution method or top-level function found in Python code."
        }))
        return

    steps = []
    call_stack = []
    truncated = False
    stdout_buf = io.StringIO()
    last_stdout_len = 0

    def tracer(frame, event, arg):
        nonlocal truncated, last_stdout_len
        if frame.f_code.co_filename != "<solution>":
            return tracer
        if event not in ("call", "line", "return"):
            return tracer
        if len(steps) >= MAX_STEPS:
            truncated = True
            return None

        if event == "call":
            call_stack.append(frame.f_code.co_name)

        cur_out = stdout_buf.getvalue()
        delta = cur_out[last_stdout_len:]
        last_stdout_len = len(cur_out)

        safe_locals = {}
        for k, v in frame.f_locals.items():
            if k == "self" or k.startswith("__"):
                continue
            if inspect.isfunction(v) or inspect.ismethod(v) or inspect.isclass(v):
                continue
            safe_locals[k] = _safe_json(v)

        steps.append({
            "line": frame.f_lineno,
            "event": event,
            "func": frame.f_code.co_name,
            "callStack": list(call_stack),
            "locals": safe_locals,
            "stdout": delta
        })

        if event == "return" and call_stack:
            call_stack.pop()
        return tracer

    TreeCls = ns.get("TreeNode", _DefaultTreeNode)
    ListCls = ns.get("ListNode", _DefaultListNode)

    def _maybe_wrap_arg(name, val):
        if not isinstance(val, list):
            return val
        if structure_hint == "tree" or name in ("root", "p", "q", "subRoot"):
            return _build_tree(val, TreeCls)
        if structure_hint == "linked_list" or name in ("head", "l1", "l2", "list1", "list2"):
            return _build_list(val, ListCls)
        return val

    try:
        with contextlib.redirect_stdout(stdout_buf):
            sys.settrace(tracer)
            try:
                if input_spec["kind"] == "named":
                    wrapped_kwargs = {k: _maybe_wrap_arg(k, v) for k, v in input_spec["args"].items()}
                    ret = target_fn(**wrapped_kwargs)
                else:
                    sig_params = list(inspect.signature(target_fn).parameters.keys())
                    wrapped_args = [
                        _maybe_wrap_arg(sig_params[i] if i < len(sig_params) else "", v)
                        for i, v in enumerate(input_spec["args"])
                    ]
                    ret = target_fn(*wrapped_args)
            finally:
                sys.settrace(None)
    except Exception as exc:
        print(json.dumps({
            "ok": False,
            "errorType": "RUNTIME_ERROR",
            "errorMessage": f"{type(exc).__name__}: {exc}"
        }))
        return

    print(json.dumps({
        "ok": True,
        "entryPoint": entry_name,
        "returnValue": _safe_json(ret),
        "steps": steps,
        "stdout": stdout_buf.getvalue(),
        "truncated": truncated
    }))

if __name__ == "__main__":
    main()
`;

export function createPythonAdapter(): LanguageAdapter {
  return {
    id: 'python',
    label: 'Python 3',
    supportsLineTrace: true,

    async detect(): Promise<LanguageCapability> {
      const info = await detectBinary('python3', ['--version']);
      return {
        id: 'python',
        label: 'Python 3',
        available: info.path !== null,
        binaryPath: info.path,
        version: info.version,
        supportsLineTrace: true,
      };
    },

    async execute(
      request: DryRunRequest,
      inputs: ParsedTestInputs,
    ): Promise<Result<ExecutionTrace>> {
      const tmpDir: string = await fs.mkdtemp(path.join(os.tmpdir(), 'algo-vis-py-'));
      try {
        const harnessPath: string = path.join(tmpDir, 'harness.py');
        const userPath: string = path.join(tmpDir, 'solution.py');
        const inputPath: string = path.join(tmpDir, 'inputs.json');

        await Promise.all([
          fs.writeFile(harnessPath, PYTHON_HARNESS, 'utf-8'),
          fs.writeFile(userPath, request.code, 'utf-8'),
          fs.writeFile(inputPath, JSON.stringify(inputs), 'utf-8'),
        ]);

        const proc = await runProcess(
          'python3',
          [harnessPath, userPath, inputPath, request.structureHint ?? 'auto'],
          {
            cwd: tmpDir,
            timeoutMs: 5000,
          },
        );

        if (!proc.ok) {
          return proc;
        }

        if (proc.value.exitCode !== 0 && proc.value.stdout.trim().length === 0) {
          return err(
            makeError(
              'RUNTIME_ERROR',
              'Python execution failed.',
              proc.value.stderr.trim(),
            ),
          );
        }

        let payload: RawPythonPayload;
        try {
          payload = JSON.parse(proc.value.stdout.trim()) as RawPythonPayload;
        } catch (e: unknown) {
          const msg: string = e instanceof Error ? e.message : String(e);
          return err(
            makeError(
              'TRACE_PARSE_ERROR',
              'Failed to parse Python execution trace.',
              `${msg}\n${proc.value.stdout}\n${proc.value.stderr}`,
            ),
          );
        }

        if (!payload.ok) {
          const code =
            payload.errorType === 'SYNTAX_ERROR'
              ? 'SYNTAX_ERROR'
              : payload.errorType === 'INVALID_INPUT'
                ? 'INVALID_INPUT'
                : 'RUNTIME_ERROR';
          return err(makeError(code, payload.errorMessage ?? 'Python execution error.'));
        }

        const codeLines: readonly string[] = request.code.split('\n');
        const rawSteps: readonly RawPythonStep[] = payload.steps ?? [];
        let prevLocals: Readonly<Record<string, string>> = {};

        const steps: TraceStep[] = rawSteps.map((raw, idx) => {
          const formattedLocals: Record<string, string> = {};
          const changedLocals: string[] = [];

          for (const [k, v] of Object.entries(raw.locals)) {
            const serialized: string = formatTraceValue(v);
            formattedLocals[k] = serialized;
            if (prevLocals[k] !== serialized) {
              changedLocals.push(k);
            }
          }

          const sourceLine: string = (codeLines[raw.line - 1] ?? '').trim();
          const changeSummary: string =
            changedLocals.length > 0
              ? ` | Updated: ${changedLocals
                  .slice(0, 3)
                  .map((k) => `${k}=${formattedLocals[k] ?? ''}`)
                  .join(', ')}`
              : '';

          let note: string;
          if (raw.event === 'call') {
            note = `Entering ${raw.func}(...) with initial inputs`;
          } else if (raw.event === 'return') {
            note = `Returning from ${raw.func}: ${formatTraceValue(payload.returnValue ?? null)}`;
          } else if (sourceLine.length > 0) {
            note = `Line ${raw.line}: \`${sourceLine}\`${changeSummary}`;
          } else {
            note = `Line ${raw.line} in ${raw.func}${changeSummary}`;
          }

          prevLocals = formattedLocals;

          return {
            stepIndex: idx,
            line: raw.line,
            event: raw.event,
            functionName: raw.func,
            callStack: raw.callStack ?? [raw.func],
            locals: formattedLocals,
            changedLocals,
            structures: inferVisualStructures(raw.locals, request.structureHint),
            stdout: raw.stdout,
            note,
          };
        });

        return ok({
          language: 'python',
          entryPoint: payload.entryPoint ?? 'solution',
          steps,
          returnValue: formatTraceValue(payload.returnValue ?? null),
          stdout: payload.stdout ?? '',
          durationMs: proc.value.durationMs,
          truncated: payload.truncated ?? false,
        });
      } finally {
        await fs.rm(tmpDir, { recursive: true, force: true }).catch(() => undefined);
      }
    },
  };
}
