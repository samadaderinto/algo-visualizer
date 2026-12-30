import { GeometryPlot } from './components/visualizers/GeometryPlot';
import { defaultSeries, geometryFrame, type GeometryFrame } from '@shared/geometry';
import { getPresetOperations, type PresetOperation } from '@shared/presetOperations';
import { comparePresetStep, type StepComparisonRow } from '@shared/stepComparison';
import { sourceLineForStep } from '@shared/traceSource';
import { normalizeProblemUrl, PROBLEM_PLATFORMS } from '@shared/problemReference';
import React, { useEffect, useLayoutEffect, useReducer, useRef, useState } from 'react';
import {
  Bookmark,
  ChevronDown,
  ChevronRight,
  Code2,
  Download,
  GitCompare,
  Moon,
  Play,
  Plus,
  Sun,
  Trash2,
} from 'lucide-react';
import { formatTraceAsMarkdown } from '@shared/exportFormatter';
import {
  INPUT_GENERATORS,
  appendGeneratedArgument,
  type InputGeneratorId,
} from '@shared/inputGenerators';
import {
  DEFAULT_SPEED_MS,
  transitionDryRun,
  transitionPersistence,
  transitionPlayback,
  type DryRunState,
  type PersistenceState,
  type PlaybackState,
} from '@shared/fsm';
import { BUILTIN_PRESETS } from '@shared/presets';
import {
  PRESET_LANGUAGE_OPTIONS,
  getPresetCodeForLanguage,
} from '@shared/presetLanguages';
import {
  STRUCTURE_TOPICS,
  type AlgorithmPreset,
  type DryRunRequest,
  type ExecutionTrace,
  type LanguageCapability,
  type LanguageId,
  type SavedVisualization,
  type StructureTopic,
  type TestCaseItem,
  type TraceStep,
} from '@shared/types';
import { TraceCodeEditor } from './components/TraceCodeEditor';
import { CodeTraceViewer } from './components/CodeTraceViewer';
import { CompareView } from './components/CompareView';
import { PlaybackBar } from './components/PlaybackBar';
import { adjacentOperation, structureChanges } from '../shared/traceOperations';
import { StructureRenderer } from './components/visualizers/StructureRenderer';

type WorkspaceMode =
  | { readonly kind: 'preset'; readonly presetId: string }
  | { readonly kind: 'custom' }
  | { readonly kind: 'compare' };

interface WorkspaceDraft {
  readonly mode: WorkspaceMode;
  readonly title: string;
  readonly problemRef: string;
  readonly problemPlatform?: string;
  readonly problemUrl?: string;
  readonly language: LanguageId;
  readonly code: string;
  readonly testCases: readonly TestCaseItem[];
  readonly activeTestCaseId: string;
  readonly conditions: readonly string[];
  readonly structureHint: DryRunRequest['structureHint'];
  readonly notes: string;
  readonly sidebarWidth: number;
  readonly editorWidth: number;
  readonly algorithmsCollapsed: boolean;
}

const DRAFT_STORAGE_KEY = 'algo-vis-workspace-draft-v1';

function loadWorkspaceDraft(): Partial<WorkspaceDraft> {
  try {
    const raw = window.localStorage.getItem(DRAFT_STORAGE_KEY);
    if (raw === null) return {};
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== 'object' || parsed === null) return {};
    return parsed as Partial<WorkspaceDraft>;
  } catch {
    return {};
  }
}

export function App(): React.JSX.Element {
  const [initialDraft] = useState<Partial<WorkspaceDraft>>(() => loadWorkspaceDraft());

  const [mode, setMode] = useState<WorkspaceMode>(
    initialDraft.mode ?? {
      kind: 'preset',
      presetId: BUILTIN_PRESETS[0]?.id ?? 'preset-bfs',
    },
  );
  const [theme, setTheme] = useState<'dark' | 'light'>(() => {
    const stored = window.localStorage.getItem('algo-vis-theme');
    return stored === 'light' ? 'light' : 'dark';
  });
  const [algorithmsCollapsed, setAlgorithmsCollapsed] = useState<boolean>(
    initialDraft.algorithmsCollapsed ?? false,
  );
  const [presetLanguage, setPresetLanguage] = useState<LanguageId>('python');

  const [capabilities, setCapabilities] = useState<readonly LanguageCapability[]>([]);
  const [savedList, setSavedList] = useState<readonly SavedVisualization[]>([]);

  // Resizable split panes
  const [sidebarWidth, setSidebarWidth] = useState<number>(initialDraft.sidebarWidth ?? 260);
  const [editorWidth, setEditorWidth] = useState<number>(initialDraft.editorWidth ?? 420);

  function startHorizontalResize(
    initialWidth: number,
    minWidth: number,
    maxWidth: number,
    onUpdate: (w: number) => void,
    startEvent: React.MouseEvent,
  ): void {
    startEvent.preventDefault();
    const startX: number = startEvent.clientX;
    const onMove = (ev: MouseEvent): void => {
      const next = Math.max(minWidth, Math.min(maxWidth, initialWidth + (ev.clientX - startX)));
      onUpdate(next);
    };
    const onUp = (): void => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
  }

  // Custom dry-run form fields (restored from autosaved local draft)
  const [title, setTitle] = useState<string>(initialDraft.title ?? '');
  const [problemRef, setProblemRef] = useState<string>(initialDraft.problemRef ?? '');
  const [problemPlatform, setProblemPlatform] = useState<string>(initialDraft.problemPlatform ?? '');
  const [problemUrl, setProblemUrl] = useState<string>(initialDraft.problemUrl ?? '');
  const questionLink: string | null = normalizeProblemUrl(problemUrl);
  const [language, setLanguage] = useState<LanguageId>(initialDraft.language ?? 'python');
  const [code, setCode] = useState<string>(initialDraft.code ?? '');
  const [testCases, setTestCases] = useState<readonly TestCaseItem[]>(
    initialDraft.testCases !== undefined && initialDraft.testCases.length > 0
      ? initialDraft.testCases
      : [{ id: 'tc-1', input: '' }],
  );
  const [generatorArgumentName, setGeneratorArgumentName] = useState<string>('');
  const [generatorError, setGeneratorError] = useState<string | null>(null);
  const [requestedTestCaseId, setActiveTestCaseId] = useState<string>(
    initialDraft.activeTestCaseId ?? 'tc-1',
  );
  const [conditions, setConditions] = useState<readonly string[]>(
    initialDraft.conditions !== undefined && initialDraft.conditions.length > 0
      ? initialDraft.conditions
      : [''],
  );
  const [structureHint, setStructureHint] = useState<DryRunRequest['structureHint']>(
    initialDraft.structureHint ?? 'auto',
  );
  const [notes, setNotes] = useState<string>(initialDraft.notes ?? '');
  const [sidebarCollapsed, setSidebarCollapsed] = useState<boolean>(false);
  const [notesCollapsed, setNotesCollapsed] = useState<boolean>(true);
  const [breakpoints, setBreakpoints] = useState<ReadonlySet<number>>(new Set());
  const [batch, setBatch] = useState<
    | { readonly kind: 'idle' | 'running' }
    | { readonly kind: 'ready'; readonly results: Readonly<Record<string, { readonly ok: boolean; readonly summary: string }>> }
  >({ kind: 'idle' });
  const batchRevision = useRef<number>(0);

  const activeTestCaseId: string =
    testCases.find((item: TestCaseItem): boolean => item.id === requestedTestCaseId)?.id ??
    testCases[0]?.id ?? 'tc-1';
  const activeTestCaseInput: string =
    testCases.find((tc) => tc.id === activeTestCaseId)?.input ??
    testCases[0]?.input ??
    '';
  const joinedConstraints: string = conditions
    .map((c) => c.trim())
    .filter((c) => c.length > 0)
    .join('\n');

  // Explicit FSMs
  const [dryRunState, dispatchDryRun] = useReducer(transitionDryRun, {
    kind: 'idle',
  } satisfies DryRunState);

  const [playbackState, dispatchPlayback] = useReducer(transitionPlayback, {
    kind: 'empty',
  } satisfies PlaybackState);

  const [persistenceState, dispatchPersistence] = useReducer(transitionPersistence, {
    kind: 'clean',
    activeId: null,
  } satisfies PersistenceState);

  const activePreset: AlgorithmPreset | undefined =
    mode.kind === 'preset'
      ? BUILTIN_PRESETS.find((p) => p.id === mode.presetId) ?? BUILTIN_PRESETS[0]
      : undefined;

  const runSequenceRef = useRef<number>(0);
  const traceMatchesInputs: boolean = dryRunState.kind === 'ready' &&
    dryRunState.request.code === code && dryRunState.request.language === language &&
    dryRunState.request.testCaseInput === activeTestCaseInput &&
    dryRunState.request.constraints === joinedConstraints &&
    (dryRunState.request.structureHint ?? 'auto') === structureHint;
  const customTrace: ExecutionTrace | null = dryRunState.kind === 'ready' && traceMatchesInputs ? dryRunState.trace : null;
  const activeTrace: ExecutionTrace | null = mode.kind === 'preset' ? activePreset?.trace ?? null : customTrace;

  const activeComplexity =
    mode.kind === 'preset'
      ? activePreset?.complexity ?? null
      : activeTrace?.complexity ?? null;

  // Sync theme to document root
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    window.localStorage.setItem('algo-vis-theme', theme);
  }, [theme]);

  // Autosave active workspace state locally so reopening never loses code, test cases, or constraints
  useEffect(() => {
    const draft: WorkspaceDraft = {
      mode,
      title,
      problemRef,
      problemPlatform,
      problemUrl,
      language,
      code,
      testCases,
      activeTestCaseId,
      conditions,
      structureHint,
      notes,
      sidebarWidth,
      editorWidth,
      algorithmsCollapsed,
    };
    try {
    window.localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(draft));
    } catch {
      // Ignore storage quota errors
    }
  }, [
    mode,
    title,
    problemRef,
    problemPlatform,
    problemUrl,
    language,
    code,
    testCases,
    activeTestCaseId,
    conditions,
    structureHint,
    notes,
    sidebarWidth,
    editorWidth,
    algorithmsCollapsed,
  ]);

  // Autosave to disk when editing an already-saved visualization
  useEffect(() => {
    if (persistenceState.kind !== 'dirty' || persistenceState.activeId === null) {
      return;
    }
    const timer = setTimeout(() => {
      void handleSave();
    }, 800);
    return () => clearTimeout(timer);
  }, [
    persistenceState.kind,
    persistenceState.activeId,
    title,
    problemRef,
    problemPlatform,
    problemUrl,
    language,
    code,
    testCases,
    activeTestCaseId,
    conditions,
    structureHint,
    notes,
  ]);

  // Load capabilities and saved visualizations on mount
  useEffect(() => {
    void (async () => {
      const [caps, savedRes] = await Promise.all([
        window.algoApi.detectLanguages(),
        window.algoApi.listVisualizations(),
      ]);
      setCapabilities(caps);
      if (savedRes.ok) {
        setSavedList(savedRes.value);
      }
    })();
  }, []);

  const playbackSpeedRef = useRef<number>(DEFAULT_SPEED_MS);
  if (playbackState.kind !== 'empty') playbackSpeedRef.current = playbackState.speedMs;

  useEffect((): void => {
    if (activeTrace !== null) {
      dispatchPlayback({ type: 'LOAD_TRACE', totalSteps: activeTrace.steps.length, speedMs: playbackSpeedRef.current });
    } else {
      dispatchPlayback({ type: 'CLEAR' });
    }
  }, [activeTrace]);

  const playbackCursorRef = useRef<number>(0);
  const breakpointLinesRef = useRef<ReadonlySet<number>>(breakpoints);
  playbackCursorRef.current = playbackState.kind === 'empty' ? 0 : playbackState.stepIndex;
  breakpointLinesRef.current = breakpoints;

  const playbackRunning: boolean = playbackState.kind === 'playing';
  useEffect((): (() => void) | undefined => {
    if (!playbackRunning) return undefined;
    let frame: number;
    let previous: number = performance.now();
    let progress: number = 0;
    const tick = (now: number): void => {
      progress += Math.max(0, now - previous) / playbackSpeedRef.current;
      previous = now;
      if (progress >= 1) {
        progress %= 1;
        const next: TraceStep | undefined = activeTrace?.steps[playbackCursorRef.current + 1];
        const line: number | null = activeTrace && next ? sourceLineForStep(activeTrace.language, next) : null;
        dispatchPlayback({ type: 'TICK' });
        if (line !== null && breakpointLinesRef.current.has(line)) dispatchPlayback({ type: 'PAUSE' });
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return (): void => cancelAnimationFrame(frame);
  }, [playbackRunning, activeTrace]);

  async function refreshSavedList(): Promise<void> {
    const res = await window.algoApi.listVisualizations();
    if (res.ok) {
      setSavedList(res.value);
    }
  }

  function handleSelectPreset(preset: AlgorithmPreset): void {
    setBreakpoints(new Set());
    if (preset.category === 'geometry') setPresetLanguage('python');
    setMode({ kind: 'preset', presetId: preset.id });
  }

  function handleNewDryRun(): void {
    runSequenceRef.current += 1;
    setBreakpoints(new Set());
    setMode({ kind: 'custom' });
    dispatchDryRun({ type: 'RESET' });
    dispatchPersistence({ type: 'NEW_DRAFT' });
    setTitle('');
    setProblemRef('');
    setProblemPlatform('');
    setProblemUrl('');
    setCode('');
    setStructureHint('auto');
    setGeneratorArgumentName('');
    setGeneratorError(null);
    setTestCases([{ id: 'tc-1', input: '' }]);
    setActiveTestCaseId('tc-1');
    setConditions(['']);
    setNotes('');
  }

  function handleLoadSaved(item: SavedVisualization): void {
    runSequenceRef.current += 1;
    setBreakpoints(new Set());
    dispatchDryRun({ type: 'RESET' });
    setMode({ kind: 'custom' });
    setGeneratorArgumentName('');
    setGeneratorError(null);
    setTitle(item.title);
    setProblemRef(item.problemRef);
    setStructureHint(item.structureHint ?? 'auto');
    setProblemPlatform(item.problemPlatform ?? '');
    setProblemUrl(item.problemUrl ?? '');
    setLanguage(item.language);
    setCode(item.code);
    if (item.testCases !== undefined && item.testCases.length > 0) {
      setTestCases(item.testCases);
      setActiveTestCaseId(item.activeTestCaseId ?? item.testCases[0]?.id ?? 'tc-1');
    } else {
      setTestCases([{ id: 'tc-1', input: item.testCaseInput }]);
      setActiveTestCaseId('tc-1');
    }
    if (item.conditions !== undefined && item.conditions.length > 0) {
      setConditions(item.conditions);
    } else {
      const loadedConds = item.constraints
        .split('\n')
        .map((c) => c.trim())
        .filter((c) => c.length > 0);
      setConditions(loadedConds.length > 0 ? loadedConds : ['']);
    }
    setNotes(item.notes);
    dispatchPersistence({ type: 'LOAD_SAVED', id: item.id });

    if (item.trace !== null) {
      const req: DryRunRequest = {
        language: item.language,
        code: item.code,
        testCaseInput: item.testCaseInput,
        constraints: item.constraints,
        structureHint: item.structureHint ?? 'auto',
      };
      dispatchDryRun({ type: 'SUBMIT', request: req });
      dispatchDryRun({ type: 'INPUTS_VALIDATED', startedAtMs: Date.now() });
      dispatchDryRun({ type: 'SUCCEEDED', trace: item.trace });
    } else {
      dispatchDryRun({ type: 'RESET' });
    }
  }

  async function handleRunDryRun(): Promise<void> {
    if (dryRunState.kind === 'running' || dryRunState.kind === 'parsing_inputs') return;
    const sequence: number = ++runSequenceRef.current;
    const request: DryRunRequest = {
      language,
      code,
      testCaseInput: activeTestCaseInput,
      constraints: joinedConstraints,
      structureHint,
    };
    dispatchDryRun({ type: 'SUBMIT', request });
    dispatchDryRun({ type: 'INPUTS_VALIDATED', startedAtMs: Date.now() });

    const res = await window.algoApi.runDryRun(request);
    if (sequence !== runSequenceRef.current) return;
    if (res.ok) {
      dispatchDryRun({ type: 'SUCCEEDED', trace: res.value });
    } else {
      dispatchDryRun({ type: 'FAILED', error: res.error });
    }
  }

  async function handleSave(): Promise<void> {
    dispatchPersistence({ type: 'SAVE_START' });
    const res = await window.algoApi.saveVisualization({
      id: persistenceState.activeId ?? undefined,
      title,
      problemRef,
      problemPlatform,
      problemUrl,
      language,
      code,
      testCaseInput: activeTestCaseInput,
      testCases,
      activeTestCaseId,
      constraints: joinedConstraints,
      conditions,
      structureHint,
      notes,
      trace: customTrace,
    });

    if (res.ok) {
      dispatchPersistence({
        type: 'SAVE_SUCCESS',
        id: res.value.id,
        savedAtIso: res.value.updatedAt,
      });
      await refreshSavedList();
    } else {
      dispatchPersistence({ type: 'SAVE_FAILED', error: res.error });
    }
  }

  async function handleDeleteSaved(id: string): Promise<void> {
    await window.algoApi.deleteVisualization(id);
    if (persistenceState.activeId === id) {
      dispatchPersistence({ type: 'NEW_DRAFT' });
    }
    await refreshSavedList();
  }

  async function handleExport(format: 'md' | 'json'): Promise<void> {
    const activeTitle: string =
      mode.kind === 'preset' ? activePreset?.title ?? 'algorithm' : title;
    const activeLang: string =
      mode.kind === 'preset' ? presetLanguage : language;
    const activeCode: string =
      mode.kind === 'preset' && activePreset !== undefined
        ? getPresetCodeForLanguage(activePreset, presetLanguage)
        : code;
    const activeInput: string =
      mode.kind === 'preset' ? activePreset?.defaultInput ?? '' : activeTestCaseInput;
    const slug: string = activeTitle.toLowerCase().replace(/[^a-z0-9]+/g, '-');

    if (format === 'md') {
      const md = formatTraceAsMarkdown({
        title: activeTitle,
        problemRef: mode.kind === 'preset' ? 'Preset' : problemRef,
        ...(mode.kind === 'custom' && problemPlatform ? { problemPlatform } : {}),
        ...(mode.kind === 'custom' && questionLink ? { problemUrl: questionLink } : {}),
        language: activeLang,
        code: activeCode,
        testCaseInput: activeInput,
        notes: mode.kind === 'custom' ? notes : undefined,
        trace: activeTrace,
      });
      await window.algoApi.exportFile(`${slug}.md`, md);
      return;
    }

    const payload = JSON.stringify(
      {
        title: activeTitle,
        problemRef: mode.kind === 'preset' ? 'Preset' : problemRef,
        ...(mode.kind === 'custom' && problemPlatform ? { problemPlatform } : {}),
        ...(mode.kind === 'custom' && questionLink ? { problemUrl: questionLink } : {}),
        language: activeLang,
        code: activeCode,
        testCaseInput: activeInput,
        trace: activeTrace,
      },
      null,
      2,
    );
    await window.algoApi.exportFile(`${slug}.json`, payload);
  }

  function handleToggleBreakpoint(line: number): void {
    setBreakpoints((prev) => {
      const next = new Set(prev);
      if (next.has(line)) {
        next.delete(line);
      } else {
        next.add(line);
      }
      return next;
    });
  }

  function handleJumpNextBreakpoint(): void {
    if (activeTrace === null || playbackState.kind === 'empty' || breakpoints.size === 0) {
      return;
    }
    const start: number = playbackState.stepIndex + 1;
    const searchPool = [
      ...activeTrace.steps.slice(start),
      ...activeTrace.steps.slice(0, start),
    ];
    const hit = searchPool.find((step: TraceStep): boolean => {
      const line: number | null = sourceLineForStep(activeTrace.language, step);
      return line !== null && breakpoints.has(line);
    });
    if (hit !== undefined) {
      dispatchPlayback({ type: 'SEEK', stepIndex: hit.stepIndex });
    }
  }

  function handleJumpQuery(query: string): void {
    if (activeTrace === null || playbackState.kind === 'empty') return;
    const eqMatch = query.match(/^([a-zA-Z_][a-zA-Z0-9_]*)\s*(?:==|=)\s*(.+)$/);
    const start: number = playbackState.stepIndex + 1;
    const searchPool = [
      ...activeTrace.steps.slice(start),
      ...activeTrace.steps.slice(0, start),
    ];

    const found = searchPool.find((step) => {
      if (eqMatch !== null) {
        const key = eqMatch[1] ?? '';
        const val = (eqMatch[2] ?? '').trim();
        return step.locals[key] === val;
      }
      return (
        step.note.toLowerCase().includes(query.toLowerCase()) ||
        Object.entries(step.locals).some(
          ([k, v]) => `${k}=${v}`.toLowerCase().includes(query.toLowerCase()),
        )
      );
    });

    if (found !== undefined) {
      dispatchPlayback({ type: 'SEEK', stepIndex: found.stepIndex });
    }
  }

  async function handleRunAllTestCases(): Promise<void> {
    const revision: number = ++batchRevision.current;
    setBatch({ kind: 'running' });
    try {
      const nextResults: Record<string, { readonly ok: boolean; readonly summary: string }> = {};
      for (const tc of testCases) {
        const res = await window.algoApi.runDryRun({
          language,
          code,
          testCaseInput: tc.input,
          constraints: joinedConstraints,
          structureHint,
        });
        if (revision !== batchRevision.current) return;
        nextResults[tc.id] = res.ok
          ? {
              ok: true,
              summary: `✓ ${res.value.returnValue} (${res.value.durationMs}ms)`,
            }
          : { ok: false, summary: `✗ ${res.error.code}` };
      }
      setBatch({ kind: 'ready', results: nextResults });
    } finally {
      if (revision === batchRevision.current) {
        setBatch((state) => state.kind === 'running' ? { kind: 'idle' } : state);
      }
    }
  }

  useLayoutEffect((): () => void => {
    setBatch({ kind: 'idle' });
    return (): void => { batchRevision.current += 1; };
  }, [mode, language, code, testCases, joinedConstraints, structureHint]);

  // Global keyboard shortcuts via ref so listener is registered once
  const keyHandlerRef = useRef<(e: KeyboardEvent) => void>(() => undefined);
  keyHandlerRef.current = (e: KeyboardEvent): void => {
    const target = e.target as HTMLElement | null;
    const isEditing: boolean =
      target !== null &&
      (target.tagName === 'INPUT' ||
        target.tagName === 'TEXTAREA' ||
        target.tagName === 'SELECT');

    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'b') {
      e.preventDefault();
      setSidebarCollapsed((prev) => !prev);
      return;
    }
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 's' && mode.kind === 'custom') {
      e.preventDefault();
      void handleSave();
      return;
    }
    if ((e.metaKey || e.ctrlKey) && e.key === 'Enter' && mode.kind === 'custom') {
      e.preventDefault();
      void handleRunDryRun();
      return;
    }

    if (isEditing || playbackState.kind === 'empty') return;

    if (e.code === 'Space') {
      e.preventDefault();
      dispatchPlayback({
        type: playbackState.kind === 'playing' ? 'PAUSE' : 'PLAY',
      });
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      dispatchPlayback({ type: 'STEP_FORWARD' });
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      dispatchPlayback({ type: 'STEP_BACKWARD' });
    }
  };

  useEffect(() => {
    const listener = (e: KeyboardEvent): void => keyHandlerRef.current(e);
    window.addEventListener('keydown', listener);
    return () => window.removeEventListener('keydown', listener);
  }, []);

  const currentStep: TraceStep | null =
    activeTrace !== null && playbackState.kind !== 'empty'
      ? (activeTrace.steps[playbackState.stepIndex] ?? null)
      : null;
  const geometry: boolean = activePreset ? activePreset.category === 'geometry' : structureHint === 'geometry';
  const frames: readonly GeometryFrame[] = React.useMemo((): GeometryFrame[] =>
    activeTrace?.steps.map(geometryFrame) ?? [], [activeTrace]);
  const names: readonly string[] = React.useMemo((): string[] =>
    Array.from(new Set(frames.flatMap((frame: GeometryFrame): string[] => [...frame.sets.keys()]))), [frames]);
  const [plotOverride, setPlotOverride] = useState<{trace: ExecutionTrace; name: string} | null>(null);
  const plotName: string = plotOverride?.trace === activeTrace ? plotOverride.name : defaultSeries(names,geometry);
  const plotCustom: boolean = !activePreset && plotName !== '';
  const operations: readonly PresetOperation[] = React.useMemo((): readonly PresetOperation[] => {
    if (activePreset) return getPresetOperations(activePreset);
    if (!plotCustom || !activeTrace) return [];
    return activeTrace.steps.map((step: TraceStep, stepIndex: number): PresetOperation => ({
      stepIndex, label: (stepIndex+1) + ' · L' + step.line + ' ' + (step.changedLocals?.join(', ') || step.event),
    }));
  },[activeTrace,activePreset,plotCustom]);
  const timelineRef = useRef<HTMLOListElement>(null);
  useLayoutEffect((): void => {
    const list: HTMLOListElement | null = timelineRef.current;
    const button: HTMLElement | null | undefined = list?.querySelector('[aria-current="step"]');
    if (!plotName || !list || !button) return;
    const box: DOMRect = list.getBoundingClientRect();
    const item: DOMRect = button.getBoundingClientRect();
    if (item.top < box.top || item.bottom > box.bottom) list.scrollTop += item.top - box.top - box.height / 3;
  }, [currentStep, plotName]);
  const comparison: readonly StepComparisonRow[] | undefined =
    (activePreset || plotCustom) && currentStep && playbackState.kind !== 'empty'
      ? comparePresetStep(activePreset?.id ?? 'custom-geometry', activeTrace?.steps[playbackState.stepIndex - 1], currentStep)
      : undefined;


  const activeSourceLine: number | null = activeTrace && currentStep
    ? sourceLineForStep(activeTrace.language, currentStep) : null;

  const visibleStdout: string = currentStep === null ? '' :
    playbackState.kind !== 'empty' && playbackState.stepIndex === playbackState.totalSteps - 1
      ? activeTrace?.stdout || currentStep.stdout
      : currentStep.stdout;

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="topbar-left">
          <span className="brand">Algo Visualizer</span>
          <button
            type="button"
            className={`nav-btn ${mode.kind === 'preset' ? 'active' : ''}`}
            onClick={() =>
              setMode({
                kind: 'preset',
                presetId: BUILTIN_PRESETS[0]?.id ?? 'preset-bfs',
              })
            }
          >
            <Code2 size={14} />
            <span>Home Presets</span>
          </button>
          <button
            type="button"
            className={`nav-btn ${mode.kind === 'custom' ? 'active' : ''}`}
            data-testid="create-dry-run-btn"
            onClick={handleNewDryRun}
          >
            <Plus size={14} />
            <span>Create / Dry-Run</span>
          </button>
          <button
            type="button"
            className={`nav-btn ${mode.kind === 'compare' ? 'active' : ''}`}
            data-testid="compare-mode-btn"
            onClick={() => setMode({ kind: 'compare' })}
          >
            <GitCompare size={14} />
            <span>Compare</span>
          </button>
        </div>

        <div className="topbar-right">
          {mode.kind !== 'compare' && activeTrace !== null && (
            <>
              <button
                type="button"
                className="btn"
                onClick={() => void handleExport('md')}
              >
                <Download size={13} />
                <span>Export .md</span>
              </button>
              <button
                type="button"
                className="btn"
                onClick={() => void handleExport('json')}
              >
                <Download size={13} />
                <span>Export .json</span>
              </button>
            </>
          )}

          <button
            type="button"
            className="btn"
            aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            data-testid="theme-toggle-btn"
            onClick={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
          >
            {theme === 'dark' ? <Sun size={13} /> : <Moon size={13} />}
            <span>{theme === 'dark' ? 'Light' : 'Dark'}</span>
          </button>

          {mode.kind === 'custom' && (
            <button
              type="button"
              className="btn"
              data-testid="save-visualization-btn"
              disabled={persistenceState.kind === 'saving'}
              onClick={() => void handleSave()}
            >
              <Bookmark size={13} />
              <span>
                {persistenceState.kind === 'saving'
                  ? 'Saving...'
                  : persistenceState.kind === 'saved'
                    ? 'Saved'
                    : 'Save'}
              </span>
            </button>
          )}
        </div>
      </header>

      <div className="main-layout">
        {!sidebarCollapsed && (
          <>
            <aside className="sidebar" style={{ width: sidebarWidth }}>
          <div>
            <button
              type="button"
              className="section-toggle"
              data-testid="algorithms-collapse-btn"
              aria-expanded={!algorithmsCollapsed}
              onClick={() => setAlgorithmsCollapsed((prev) => !prev)}
            >
              <span>Algorithms ({BUILTIN_PRESETS.length})</span>
              {algorithmsCollapsed ? (
                <ChevronRight size={13} />
              ) : (
                <ChevronDown size={13} />
              )}
            </button>
            {!algorithmsCollapsed &&
              BUILTIN_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  className={`list-item ${
                    mode.kind === 'preset' && mode.presetId === preset.id ? 'active' : ''
                  }`}
                  onClick={() => handleSelectPreset(preset)}
                >
                  <span className="list-item-title">{preset.title}</span>
                  <span className="list-item-meta">{preset.category.toUpperCase()}</span>
                </button>
              ))}
          </div>

          <div>
            <div className="section-label">Saved ({savedList.length})</div>
            {savedList.length === 0 ? (
              <div style={{ color: 'var(--text-dim)', fontSize: 12 }}>
                No saved visualizations yet.
              </div>
            ) : (
              savedList.map((item) => (
                <div
                  key={item.id}
                  className={`list-item ${
                    mode.kind === 'custom' && persistenceState.activeId === item.id
                      ? 'active'
                      : ''
                  }`}
                  style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}
                >
                  <button
                    type="button"
                    style={{
                      background: 'transparent',
                      border: 'none',
                      textAlign: 'left',
                      cursor: 'pointer',
                      flex: 1,
                      padding: 0,
                    }}
                    onClick={() => handleLoadSaved(item)}
                  >
                    <div className="list-item-title">{item.title}</div>
                    <div className="list-item-meta">
                      {[item.problemPlatform, item.problemRef].filter(Boolean).join(' · ') || item.language}
                    </div>
                  </button>
                  <button
                    type="button"
                    aria-label={`Delete ${item.title}`}
                    style={{
                      background: 'transparent',
                      border: 'none',
                      cursor: 'pointer',
                      color: 'var(--text-dim)',
                    }}
                    onClick={() => void handleDeleteSaved(item.id)}
                  >
                    <Trash2 size={12} />
                  </button>
                </div>
              ))
            )}
          </div>
            </aside>

            <div
              className="resize-handle"
              role="separator"
              aria-orientation="vertical"
              aria-label="Resize sidebar"
              onMouseDown={(e) =>
                startHorizontalResize(sidebarWidth, 180, 440, setSidebarWidth, e)
              }
            />
          </>
        )}

        <main className="workspace">
          {mode.kind === 'compare' ? (
            <CompareView capabilities={capabilities} />
          ) : (
            <>
          <div className="workspace-grid">
            <section className="panel" style={{ width: editorWidth, flexShrink: 0 }}>
              {mode.kind === 'preset' && activePreset !== undefined ? (
                <>
                  <div>
                    <div className="row-between">
                      <h2 style={{ margin: 0, fontSize: 15 }}>{activePreset.title}</h2>
                      <span className="pill">{activePreset.category}</span>
                    </div>
                    <p style={{ color: 'var(--text-muted)', margin: '6px 0 0' }}>
                      {activePreset.summary}
                    </p>
                  </div>

                  <div>
                    <span className="field-label">Test Case</span>
                    <div className="local-item">{activePreset.defaultInput}</div>
                  </div>

                  <div>
                    <div className="row-between" style={{ marginBottom: 4 }}>
                      <span className="field-label" style={{ margin: 0 }}>
                        Language
                      </span>
                      <select
                        className="select"
                        aria-label="Preset language"
                        data-testid="preset-language-select"
                        style={{ width: 150, padding: '3px 8px', fontSize: 11.5 }}
                        disabled={activePreset.category === 'geometry'}
                        value={presetLanguage}
                        onChange={(e) => setPresetLanguage(e.target.value as LanguageId)}
                      >
                        {PRESET_LANGUAGE_OPTIONS.map((opt) => (
                          <option key={opt.id} value={opt.id}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <CodeTraceViewer
                    code={getPresetCodeForLanguage(activePreset, presetLanguage)}
                    activeLine={
                      presetLanguage === 'python' ? (currentStep?.line ?? null) : null
                    }
                    title={`Algorithm Code (${presetLanguage})`}
                    breakpoints={breakpoints}
                    onToggleBreakpoint={handleToggleBreakpoint}
                  />
                </>
              ) : (
                <>
                  <div className="row">
                    <div style={{ flex: 1 }}>
                      <label className="field-label" htmlFor="vis-title">
                        Title
                      </label>
                      <input
                        id="vis-title"
                        className="input"
                        value={title}
                        onChange={(e) => {
                          setTitle(e.target.value);
                          dispatchPersistence({ type: 'MARK_DIRTY' });
                        }}
                      />
                    </div>
                    <div style={{ width: 120 }}>
                      <label className="field-label" htmlFor="vis-problem">
                        Problem
                      </label>
                      <input
                        id="vis-problem"
                        className="input"
                        placeholder="Optional ID"
                        value={problemRef}
                        onChange={(e) => {
                          setProblemRef(e.target.value);
                          dispatchPersistence({ type: 'MARK_DIRTY' });
                        }}
                      />
                    </div>
                  </div>

                  <div>
                    <label className="field-label" htmlFor="vis-platform">Platform</label>
                    <select
                      id="vis-platform"
                      className="select"
                      value={problemPlatform}
                      onChange={(event: React.ChangeEvent<HTMLSelectElement>): void => {
                        setProblemPlatform(event.target.value);
                        dispatchPersistence({ type: 'MARK_DIRTY' });
                      }}
                    >
                      <option value="">Select platform…</option>
                      {PROBLEM_PLATFORMS.map((platform: string): React.JSX.Element => (
                        <option key={platform} value={platform}>{platform}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <div className="row-between">
                      <label className="field-label" htmlFor="vis-url">Question URL</label>
                      {questionLink && <a href={questionLink} target="_blank" rel="noreferrer">Open question</a>}
                    </div>
                    <input
                      id="vis-url"
                      className="input"
                      type="url"
                      placeholder="https://"
                      value={problemUrl}
                      onChange={(event: React.ChangeEvent<HTMLInputElement>): void => {
                        setProblemUrl(event.target.value);
                        dispatchPersistence({ type: 'MARK_DIRTY' });
                      }}
                    />
                  </div>

                  <div className="row">
                    <div style={{ flex: 1 }}>
                      <label className="field-label" htmlFor="vis-lang">
                        Language
                      </label>
                      <select
                        id="vis-lang"
                        className="select"
                        value={language}
                        onChange={(e) => {
                          setLanguage(e.target.value as LanguageId);
                          dispatchPersistence({ type: 'MARK_DIRTY' });
                        }}
                      >
                        {capabilities.length > 0 ? (
                          capabilities.map((cap) => (
                            <option key={cap.id} value={cap.id}>
                              {cap.label}
                              {cap.available ? '' : ' (not installed)'}
                            </option>
                          ))
                        ) : (
                          <>
                            <option value="python">Python 3</option>
                            <option value="javascript">JavaScript (Node)</option>
                            <option value="typescript">TypeScript (Node)</option>
                            <option value="cpp">C++ (clang++)</option>
                            <option value="c">C (clang)</option>
                            <option value="java">Java (javac/java)</option>
                            <option value="csharp">C# (dotnet)</option>
                            <option value="go">Go</option>
                            <option value="rust">Rust (rustc)</option>
                            <option value="swift">Swift</option>
                            <option value="kotlin">Kotlin (kotlinc)</option>
                            <option value="dart">Dart</option>
                            <option value="php">PHP</option>
                            <option value="ruby">Ruby</option>
                            <option value="scala">Scala</option>
                            <option value="racket">Racket</option>
                            <option value="erlang">Erlang (escript)</option>
                            <option value="elixir">Elixir</option>
                          </>
                        )}
                      </select>
                    </div>

                    <div style={{ width: 170 }}>
                      <label className="field-label" htmlFor="vis-hint">
                        Topic / Structure
                      </label>
                      <select
                        id="vis-hint"
                        className="select"
                        value={structureHint}
                        onChange={(event: React.ChangeEvent<HTMLSelectElement>): void => {
                          setStructureHint(event.target.value as StructureTopic);
                          dispatchPersistence({ type: 'MARK_DIRTY' });
                        }}
                      >
                        {STRUCTURE_TOPICS.map((topic) => (
                          <option key={topic.id} value={topic.id}>
                            {topic.label}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <TraceCodeEditor
                    code={code}
                    activeLine={activeSourceLine}
                    breakpoints={breakpoints}
                    onToggleBreakpoint={handleToggleBreakpoint}
                    onChange={(value: string): void => {
                      setCode(value);
                      dispatchPersistence({ type: 'MARK_DIRTY' });
                    }}
                  />

                  <div>
                    <div className="row-between" style={{ marginBottom: 4 }}>
                      <span className="field-label" style={{ margin: 0 }}>
                        Test Cases (select 1 active to run)
                      </span>
                      <div className="row" style={{ gap: 4 }}>
                        <select
                          className="select"
                          aria-label="Add generated argument"
                          style={{ width: 120, padding: '2px 6px', fontSize: 11 }}
                          value=""
                          onChange={(e) => {
                            const val = e.target.value as InputGeneratorId | '';
                            if (val === '') return;
                            const generated: ReturnType<typeof appendGeneratedArgument> = appendGeneratedArgument(
                              activeTestCaseInput, val, generatorArgumentName,
                            );
                            if (!generated.ok) {
                              setGeneratorError(generated.error.message);
                              return;
                            }
                            setGeneratorError(null);
                            setGeneratorArgumentName('');
                            setTestCases((prev) =>
                              prev.map((item) =>
                                item.id === activeTestCaseId
                                  ? { ...item, input: generated.value }
                                  : item,
                              ),
                            );
                            dispatchPersistence({ type: 'MARK_DIRTY' });
                          }}
                        >
                          <option value="">Add argument…</option>
                          {INPUT_GENERATORS.map((g) => (
                            <option key={g.id} value={g.id}>
                              {g.label}
                            </option>
                          ))}
                        </select>
                        <button
                          type="button"
                          className="btn"
                          style={{ padding: '2px 8px', fontSize: 11 }}
                          disabled={batch.kind === 'running'}
                          onClick={() => void handleRunAllTestCases()}
                        >
                          <span>{batch.kind === 'running' ? 'Running...' : 'Run All'}</span>
                        </button>
                        <button
                          type="button"
                          className="btn"
                          style={{ padding: '2px 8px', fontSize: 11 }}
                          data-testid="add-testcase-btn"
                          onClick={() => {
                            const newId = `tc-${Date.now()}`;
                            setTestCases((prev) => [...prev, { id: newId, input: '' }]);
                            setActiveTestCaseId(newId);
                            dispatchPersistence({ type: 'MARK_DIRTY' });
                          }}
                        >
                          <Plus size={11} />
                          <span>Add Case</span>
                        </button>
                      </div>
                    </div>
                    <input
                      className="input"
                      aria-label="Generated argument name"
                      placeholder="Argument name (optional)"
                      value={generatorArgumentName}
                      onChange={(event: React.ChangeEvent<HTMLInputElement>): void => {
                        setGeneratorArgumentName(event.target.value);
                        setGeneratorError(null);
                      }}
                    />
                    {generatorError && <div className="error-banner" role="alert">{generatorError}</div>}
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                      {testCases.map((tc, idx) => {
                        const isActive: boolean = tc.id === activeTestCaseId;
                        const batchStatus = batch.kind === 'ready' ? batch.results[tc.id] : undefined;
                        return (
                          <div key={tc.id} className="row">
                            <button
                              type="button"
                              className={`btn ${isActive ? 'btn-primary' : ''}`}
                              style={{ padding: '5px 8px', fontSize: 11, flexShrink: 0 }}
                              onClick={() => { setActiveTestCaseId(tc.id); setGeneratorError(null); }}
                              title="Set active test case"
                            >
                              #{idx + 1}
                            </button>
                            <input
                              className="input"
                              aria-label={`Test case ${idx + 1}`}
                              placeholder="Values in parameter order, or name = value"
                              value={tc.input}
                              onChange={(e) => {
                                const val = e.target.value;
                                setTestCases((prev) =>
                                  prev.map((item) =>
                                    item.id === tc.id ? { ...item, input: val } : item,
                                  ),
                                );
                                dispatchPersistence({ type: 'MARK_DIRTY' });
                              }}
                            />
                            {batchStatus !== undefined && (
                              <span
                                className="pill"
                                style={{
                                  flexShrink: 0,
                                  borderColor: batchStatus.ok
                                    ? 'var(--border-strong)'
                                    : 'var(--error-border)',
                                  color: batchStatus.ok
                                    ? 'var(--text)'
                                    : 'var(--error-text)',
                                }}
                              >
                                {batchStatus.summary}
                              </span>
                            )}
                            {testCases.length > 1 && (
                              <button
                                type="button"
                                className="btn"
                                style={{ padding: '5px 7px' }}
                                aria-label={`Remove test case ${idx + 1}`}
                                onClick={() => {
                                  const remaining = testCases.filter((item) => item.id !== tc.id);
                                  setTestCases(remaining);
                                  if (isActive && remaining[0] !== undefined) {
                                    setActiveTestCaseId(remaining[0].id);
                                  }
                                }}
                              >
                                <Trash2 size={12} />
                              </button>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  <div>
                    <div className="row-between" style={{ marginBottom: 4 }}>
                      <span className="field-label" style={{ margin: 0 }}>
                        Constraints / Conditions
                      </span>
                      <button
                        type="button"
                        className="btn"
                        style={{ padding: '2px 8px', fontSize: 11 }}
                        data-testid="add-condition-btn"
                        onClick={() => {
                          setConditions((prev) => [...prev, '']);
                          dispatchPersistence({ type: 'MARK_DIRTY' });
                        }}
                      >
                        <Plus size={11} />
                        <span>Add Condition</span>
                      </button>
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                      {conditions.map((cond, idx) => (
                        <div key={idx} className="row">
                          <span
                            className="pill"
                            style={{ minWidth: 26, textAlign: 'center', flexShrink: 0 }}
                          >
                            {idx + 1}:
                          </span>
                          <input
                            className="input"
                            aria-label={`Condition ${idx + 1}`}
                            placeholder="0 < n < len(k)"
                            value={cond}
                            onChange={(e) => {
                              const val = e.target.value;
                              setConditions((prev) =>
                                prev.map((c, cIdx) => (cIdx === idx ? val : c)),
                              );
                              dispatchPersistence({ type: 'MARK_DIRTY' });
                            }}
                          />
                          {conditions.length > 1 && (
                            <button
                              type="button"
                              className="btn"
                              style={{ padding: '5px 7px' }}
                              aria-label={`Remove condition ${idx + 1}`}
                              onClick={() =>
                                setConditions((prev) => prev.filter((_, cIdx) => cIdx !== idx))
                              }
                            >
                              <Trash2 size={12} />
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>

                  <div>
                    <button
                      type="button"
                      className="section-toggle"
                      onClick={() => setNotesCollapsed((prev) => !prev)}
                    >
                      <span>Notes & Intuition</span>
                      {notesCollapsed ? (
                        <ChevronRight size={13} />
                      ) : (
                        <ChevronDown size={13} />
                      )}
                    </button>
                    {!notesCollapsed && (
                      <textarea
                        className="textarea"
                        rows={3}
                        placeholder="Jot down intuition, edge cases, or gotchas (included in .md export)..."
                        value={notes}
                        onChange={(e) => {
                          setNotes(e.target.value);
                          dispatchPersistence({ type: 'MARK_DIRTY' });
                        }}
                      />
                    )}
                  </div>

                  <button
                    type="button"
                    className="btn btn-primary"
                    data-testid="run-dry-run-btn"
                    disabled={dryRunState.kind === 'running'}
                    onClick={() => void handleRunDryRun()}
                  >
                    <Play size={13} />
                    <span>
                      {dryRunState.kind === 'running' ? 'Running Dry-Run...' : 'Dry Run'}
                    </span>
                  </button>

                  {dryRunState.kind === 'error' && (
                    <div className="error-banner" role="alert" data-testid="error-banner">
                      <strong>{dryRunState.error.code}:</strong> {dryRunState.error.message}
                      {dryRunState.error.details !== undefined && (
                        <pre style={{ margin: '6px 0 0', whiteSpace: 'pre-wrap' }}>
                          {dryRunState.error.details}
                        </pre>
                      )}
                    </div>
                  )}

                  {persistenceState.kind === 'save_error' && (
                    <div className="error-banner" role="alert">
                      {persistenceState.error.message}
                    </div>
                  )}
                </>
              )}
            </section>

            <div
              className="resize-handle"
              role="separator"
              aria-orientation="vertical"
              aria-label="Resize code and visualizer panels"
              onMouseDown={(e) =>
                startHorizontalResize(editorWidth, 280, 760, setEditorWidth, e)
              }
            />

            <section className="panel" style={{ flex: 1 }}>
              {currentStep === null ? (
                <div style={{ color: 'var(--text-dim)', marginTop: 24 }}>
                  Paste your LeetCode solution and test case, then click Dry Run to inspect
                  execution step-by-step.
                </div>
              ) : (
                <>
                  <div className="row-between">
                    <div>
                      <span className="pill">{currentStep.functionName}</span>{' '}
                      {activeSourceLine !== null && <span className="pill">line {activeSourceLine}</span>}
                    </div>
                    {activeTrace !== null && (
                      <span className="pill">
                        return: {activeTrace.returnValue}
                      </span>
                    )}
                  </div>

                  <div className="stage-card">
                    <div className="section-label">What&apos;s Happening</div>
                    <div data-testid="step-note">{currentStep.note}</div>
                    {activeTrace && playbackState.kind !== 'empty' && (
                      <div className="row">
                        {([-1, 1] as const).map((direction): React.JSX.Element => (
                          <button type="button" className="btn" key={direction}
                            disabled={direction < 0 ? playbackState.stepIndex === 0 : playbackState.stepIndex === activeTrace.steps.length - 1}
                            onClick={() => dispatchPlayback({ type: 'SEEK', stepIndex: adjacentOperation(activeTrace.steps, playbackState.stepIndex, direction) })}>
                            {direction < 0 ? 'Previous operation' : 'Next operation'}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  {activeTrace && playbackState.kind !== 'empty' && names.length > 0 && (
                    <GeometryPlot key={JSON.stringify([plotName,activeTrace.entryPoint])} frames={frames} index={playbackState.stepIndex}
                      name={plotName} names={names} hull={activePreset?.id === 'preset-hull'}
                      select={(name: string): void => setPlotOverride({trace: activeTrace,name})}/>
                  )}
                  {geometry && !names.length && <div className="stage-card">Use a list of numeric [x, y] pairs to plot coordinates.</div>}
                  {operations.length > 0 && playbackState.kind !== 'empty' && (
                    <nav className={'stage-card operation-timeline' + (plotName ? ' plot-timeline' : '')} aria-label="Operation timeline">
                      <h3 className="section-label">Operation timeline</h3>
                      <ol ref={timelineRef}>
                        {operations.map((operation: PresetOperation): React.JSX.Element => (
                          <li key={operation.stepIndex}>
                            <button
                              type="button"
                              className="btn"
                              aria-current={playbackState.stepIndex === operation.stepIndex ? 'step' : undefined}
                              onClick={(): void => dispatchPlayback({ type: 'SEEK', stepIndex: operation.stepIndex })}
                            >
                              {operation.label}
                            </button>
                          </li>
                        ))}
                      </ol>
                    </nav>
                  )}

                  {comparison !== undefined && (
                    <section className="stage-card step-comparison" aria-label="Before and after">
                      <h3 className="section-label">Before and after</h3>
                      {comparison.length === 0 ? <p>No tracked values changed.</p> : (
                        <table>
                          <thead><tr><th scope="col">Value</th><th scope="col">Before</th><th scope="col">After</th></tr></thead>
                          <tbody>{comparison.map((row: StepComparisonRow): React.JSX.Element => (
                            <tr key={row.label}>
                              <th scope="row">{row.label}</th>
                              <td>{row.before ?? '—'}</td>
                              <td className="changed">{row.after ?? '—'}</td>
                            </tr>
                          ))}</tbody>
                        </table>
                      )}
                    </section>
                  )}

                  {activeComplexity !== null && (
                    <div className="stage-card" data-testid="complexity-card">
                      <div className="row-between" style={{ marginBottom: 6 }}>
                        <span className="section-label" style={{ margin: 0 }}>
                          Complexity
                        </span>
                        <div className="row">
                          <span className="pill">Time: {activeComplexity.time}</span>
                          <span className="pill">Space: {activeComplexity.space}</span>
                        </div>
                      </div>
                      <div style={{ color: 'var(--text-muted)', fontSize: 12.5 }}>
                        {activeComplexity.why}
                      </div>
                    </div>
                  )}

                  {currentStep.callStack !== undefined && currentStep.callStack.length > 0 && (
                    <div className="stage-card" data-testid="call-stack-card">
                      <div className="section-label">Call Stack / Recursion</div>
                      <div className="row" style={{ flexWrap: 'wrap' }}>
                        {currentStep.callStack.map((fn, idx) => (
                          <React.Fragment key={`${fn}-${idx}`}>
                            <span className="pill">{fn}()</span>
                            {idx < (currentStep.callStack?.length ?? 0) - 1 && (
                              <span style={{ color: 'var(--text-dim)' }}>→</span>
                            )}
                          </React.Fragment>
                        ))}
                      </div>
                    </div>
                  )}

                  {currentStep.structures.map((struct, idx) => (
                    <div key={`${struct.name}-${idx}`}>
                      <StructureRenderer structure={struct} previous={playbackState.kind === 'empty' ? undefined :
                        activeTrace?.steps[playbackState.stepIndex - 1]?.structures.find((item): boolean => item.name === struct.name && item.kind === struct.kind)} />
                      {struct.kind === 'array' && Object.keys(struct.pointers).some((name: string): boolean => currentStep.note.toLowerCase().split(/[^a-z0-9_]+/).includes(name.toLowerCase())) && (
                        <div className="step-note">{currentStep.note}</div>
                      )}
                      {(() => {
                        const changes = structureChanges(
                          playbackState.kind === 'empty'
                            ? undefined
                            : activeTrace?.steps[playbackState.stepIndex - 1],
                          struct,
                        );
                        if (changes.length === 0) return null;
                        return (
                          <div className="row" style={{ flexWrap: 'wrap', marginTop: 6 }}>
                            {changes.map((change: string): React.JSX.Element => (
                              <span className="pill" key={change}>
                                {change}
                              </span>
                            ))}
                          </div>
                        );
                      })()}
                    </div>
                  ))}

                  <div className="stage-card">
                    <div className="section-label">Local Variables</div>
                    <div className="locals-grid">
                      {Object.entries(currentStep.locals).map(([k, v]) => {
                        const isChanged: boolean =
                          currentStep.changedLocals?.includes(k) ?? false;
                        return (
                          <div
                            key={k}
                            className={`local-item ${isChanged ? 'changed' : ''}`}
                          >
                            <span style={{ color: 'var(--text-muted)' }}>{k}</span> = {v}
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {visibleStdout.length > 0 && (
                    <div className="stage-card">
                      <div className="section-label">Stdout</div>
                      <pre style={{ margin: 0, fontFamily: 'var(--font-mono)' }}>
                        {visibleStdout}
                      </pre>
                    </div>
                  )}
                </>
              )}
            </section>
          </div>

          <PlaybackBar
            state={playbackState}
            dispatch={dispatchPlayback}
            hasBreakpoints={breakpoints.size > 0}
            onJumpNextBreakpoint={handleJumpNextBreakpoint}
            onJumpQuery={handleJumpQuery}
          />
            </>
          )}
        </main>
      </div>
    </div>
  );
}
