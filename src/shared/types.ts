export type LanguageId =
  | 'python'
  | 'javascript'
  | 'typescript'
  | 'cpp'
  | 'c'
  | 'java'
  | 'csharp'
  | 'go'
  | 'rust'
  | 'swift'
  | 'kotlin'
  | 'dart'
  | 'php'
  | 'ruby'
  | 'scala'
  | 'racket'
  | 'erlang'
  | 'elixir';

export interface LanguageCapability {
  readonly id: LanguageId;
  readonly label: string;
  readonly available: boolean;
  readonly binaryPath: string | null;
  readonly version: string | null;
  readonly supportsLineTrace: boolean;
}

export type NodeVisualState = 'default' | 'active' | 'visited' | 'frontier' | 'found';
export type EdgeVisualState = 'default' | 'active' | 'visited';

export interface VisualNode {
  readonly id: string;
  readonly label: string;
  readonly value?: string | number;
  readonly state: NodeVisualState;
}

export interface VisualEdge {
  readonly from: string;
  readonly to: string;
  readonly weight?: number;
  readonly directed: boolean;
  readonly state: EdgeVisualState;
}

export type ScalarValue = string | number | boolean | null;

export interface ArrayConnection {
  readonly fromIndex: number;
  readonly toIndex: number;
  readonly label?: string;
}

export type VisualStructure =
  | {
      readonly kind: 'array';
      readonly name: string;
      readonly items: readonly ScalarValue[];
      readonly pointers: Readonly<Record<string, number>>;
      readonly activeIndices: readonly number[];
      readonly visitedIndices: readonly number[];
      readonly connections?: readonly ArrayConnection[];
    }
  | {
      readonly kind: 'map';
      readonly name: string;
      readonly entries: readonly (readonly [string, string])[];
      readonly activeKeys: readonly string[];
    }
  | {
      readonly kind: 'matrix';
      readonly name: string;
      readonly rows: readonly (readonly ScalarValue[])[];
      readonly activeCells: readonly (readonly [number, number])[];
      readonly visitedCells: readonly (readonly [number, number])[];
    }
  | {
      readonly kind: 'graph';
      readonly name: string;
      readonly nodes: readonly VisualNode[];
      readonly edges: readonly VisualEdge[];
    }
  | {
      readonly kind: 'heap';
      readonly name: string;
      readonly items: readonly (string | number)[];
      readonly activeIndices: readonly number[];
    }
  | {
      readonly kind: 'tree';
      readonly name: string;
      readonly nodes: readonly VisualNode[];
      readonly edges: readonly VisualEdge[];
    }
  | {
      readonly kind: 'linked_list';
      readonly name: string;
      readonly nodes: readonly VisualNode[];
      readonly cycleToIndex: number | null;
    };

export type TraceEventKind = 'call' | 'line' | 'return' | 'preset';

export interface TraceStep {
  readonly stepIndex: number;
  readonly line: number;
  readonly event: TraceEventKind;
  readonly functionName: string;
  readonly callStack?: readonly string[];
  readonly locals: Readonly<Record<string, string>>;
  readonly changedLocals?: readonly string[];
  readonly structures: readonly VisualStructure[];
  readonly stdout: string;
  readonly note: string;
}

export interface ComplexityInfo {
  readonly time: string;
  readonly space: string;
  readonly why: string;
}

export interface ExecutionTrace {
  readonly language: LanguageId | 'preset';
  readonly entryPoint: string;
  readonly steps: readonly TraceStep[];
  readonly returnValue: string;
  readonly stdout: string;
  readonly durationMs: number;
  readonly truncated: boolean;
  readonly complexity?: ComplexityInfo;
}

export type StructureTopic =
  | 'auto'
  | 'array'
  | 'string'
  | 'linked_list'
  | 'stack_queue'
  | 'hash_map'
  | 'tree'
  | 'trie'
  | 'heap'
  | 'graph'
  | 'union_find'
  | 'matrix'
  | 'dp'
  | 'geometry'
  | 'greedy'
  | 'backtracking'
  | 'binary_search'
  | 'bit_manipulation';

export const STRUCTURE_TOPICS: readonly {
  readonly id: StructureTopic;
  readonly label: string;
}[] = [
  { id: 'auto', label: 'Auto-Detect' },
  { id: 'array', label: 'Array / Two Pointers / Sliding Window' },
  { id: 'string', label: 'String / Pattern Matching (KMP, Z)' },
  { id: 'linked_list', label: 'Linked List' },
  { id: 'stack_queue', label: 'Stack / Queue / Monotonic' },
  { id: 'hash_map', label: 'Hash Map / Hash Set' },
  { id: 'binary_search', label: 'Binary Search' },
  { id: 'tree', label: 'Tree / BST / Segment Tree / BIT' },
  { id: 'trie', label: 'Trie (Prefix Tree)' },
  { id: 'heap', label: 'Heap / Priority Queue' },
  { id: 'graph', label: 'Graph / DAG / Shortest Path' },
  { id: 'union_find', label: 'Union-Find (DSU)' },
  { id: 'matrix', label: 'Matrix / 2D Grid' },
  { id: 'geometry', label: 'Computational Geometry' },
  { id: 'greedy', label: 'Greedy' },
  { id: 'dp', label: 'Dynamic Programming (DP)' },
  { id: 'backtracking', label: 'Backtracking / Recursion' },
  { id: 'bit_manipulation', label: 'Bit Manipulation' },
];

export interface DryRunRequest {
  readonly language: LanguageId;
  readonly code: string;
  readonly testCaseInput: string;
  readonly constraints: string;
  readonly structureHint?: StructureTopic;
}

export interface TestCaseItem {
  readonly id: string;
  readonly input: string;
}

export interface SavedVisualization {
  readonly id: string;
  readonly title: string;
  readonly problemRef: string;
  readonly problemPlatform?: string;
  readonly problemUrl?: string;
  readonly language: LanguageId;
  readonly code: string;
  readonly testCaseInput: string;
  readonly testCases?: readonly TestCaseItem[];
  readonly activeTestCaseId?: string;
  readonly constraints: string;
  readonly conditions?: readonly string[];
  readonly structureHint?: StructureTopic;
  readonly notes: string;
  readonly trace: ExecutionTrace | null;
  readonly createdAt: string;
  readonly updatedAt: string;
}

export interface SaveVisualizationInput {
  readonly id?: string;
  readonly title: string;
  readonly problemRef: string;
  readonly problemPlatform?: string;
  readonly problemUrl?: string;
  readonly language: LanguageId;
  readonly code: string;
  readonly testCaseInput: string;
  readonly testCases?: readonly TestCaseItem[];
  readonly activeTestCaseId?: string;
  readonly constraints: string;
  readonly conditions?: readonly string[];
  readonly structureHint?: StructureTopic;
  readonly notes: string;
  readonly trace: ExecutionTrace | null;
}

export type PresetCategory =
  | 'geometry'
  | 'array'
  | 'graph'
  | 'greedy'
  | 'sorting'
  | 'search'
  | 'string'
  | 'dp'
  | 'heap'
  | 'hashing';

export interface AlgorithmPreset {
  readonly id: string;
  readonly title: string;
  readonly category: PresetCategory;
  readonly summary: string;
  readonly complexity: ComplexityInfo;
  readonly defaultInput: string;
  readonly codeSnippet: string;
  readonly trace: ExecutionTrace;
}
