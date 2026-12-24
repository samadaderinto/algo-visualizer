import type { AlgorithmPreset, LanguageId } from './types';
import {
  BINARY_SEARCH_SNIPPETS,
  BUBBLE_SORT_SNIPPETS,
  LIS_SNIPPETS,
  QUICK_SORT_SNIPPETS,
  type SnippetMap,
} from './presetSnippets/arrayAndSearch';
import {
  BFS_SNIPPETS,
  DFS_SNIPPETS,
  DIJKSTRA_SNIPPETS,
  HEAP_SNIPPETS,
} from './presetSnippets/graphAndHeap';
import {
  KMP_SNIPPETS,
  QUEUE_SNIPPETS,
  STACK_SNIPPETS,
  TRIE_SNIPPETS,
} from './presetSnippets/stringAndStructures';
import {
  BITMASK_SNIPPETS,
  BST_SNIPPETS,
  LINKED_LIST_SNIPPETS,
} from './presetSnippets/bstListBitmask';

export const PRESET_LANGUAGE_OPTIONS: readonly {
  readonly id: LanguageId;
  readonly label: string;
}[] = [
  { id: 'python', label: 'Python 3' },
  { id: 'javascript', label: 'JavaScript' },
  { id: 'typescript', label: 'TypeScript' },
  { id: 'cpp', label: 'C++' },
  { id: 'c', label: 'C' },
  { id: 'java', label: 'Java' },
  { id: 'csharp', label: 'C#' },
  { id: 'go', label: 'Go' },
  { id: 'rust', label: 'Rust' },
  { id: 'swift', label: 'Swift' },
  { id: 'kotlin', label: 'Kotlin' },
  { id: 'dart', label: 'Dart' },
  { id: 'php', label: 'PHP' },
  { id: 'ruby', label: 'Ruby' },
  { id: 'scala', label: 'Scala' },
  { id: 'racket', label: 'Racket' },
  { id: 'erlang', label: 'Erlang' },
  { id: 'elixir', label: 'Elixir' },
];

const TWO_SUM_SNIPPETS: SnippetMap = {
  python: `def two_sum(nums, target):
    seen = {}
    for i, x in enumerate(nums):
        diff = target - x
        if diff in seen:
            return [seen[diff], i]
        seen[x] = i`,
  javascript: `function twoSum(nums, target) {
  const seen = new Map();
  for (let i = 0; i < nums.length; i++) {
    const diff = target - nums[i];
    if (seen.has(diff)) return [seen.get(diff), i];
    seen.set(nums[i], i);
  }
  return [];
}`,
  typescript: `function twoSum(nums: number[], target: number): number[] {
  const seen = new Map<number, number>();
  for (let i = 0; i < nums.length; i++) {
    const diff = target - nums[i]!;
    if (seen.has(diff)) return [seen.get(diff)!, i];
    seen.set(nums[i]!, i);
  }
  return [];
}`,
  cpp: `vector<int> twoSum(vector<int>& nums, int target) {
    unordered_map<int, int> seen;
    for (int i = 0; i < (int)nums.size(); ++i) {
        int diff = target - nums[i];
        if (seen.count(diff)) return {seen[diff], i};
        seen[nums[i]] = i;
    }
    return {};
}`,
  c: `int* twoSum(int* nums, int n, int target, int* returnSize) {
    for (int i = 0; i < n; i++) {
        for (int j = i + 1; j < n; j++) {
            if (nums[i] + nums[j] == target) {
                int* res = malloc(2 * sizeof(int));
                res[0] = i; res[1] = j; *returnSize = 2;
                return res;
            }
        }
    }
    *returnSize = 0; return NULL;
}`,
  java: `public int[] twoSum(int[] nums, int target) {
    Map<Integer, Integer> seen = new HashMap<>();
    for (int i = 0; i < nums.length; i++) {
        int diff = target - nums[i];
        if (seen.containsKey(diff)) return new int[]{seen.get(diff), i};
        seen.put(nums[i], i);
    }
    return new int[]{};
}`,
  csharp: `public int[] TwoSum(int[] nums, int target) {
    var seen = new Dictionary<int, int>();
    for (int i = 0; i < nums.Length; i++) {
        int diff = target - nums[i];
        if (seen.ContainsKey(diff)) return new int[] { seen[diff], i };
        seen[nums[i]] = i;
    }
    return Array.Empty<int>();
}`,
  go: `func twoSum(nums []int, target int) []int {
    seen := make(map[int]int)
    for i, x := range nums {
        if j, ok := seen[target-x]; ok {
            return []int{j, i}
        }
        seen[x] = i
    }
    return nil
}`,
  rust: `pub fn two_sum(nums: Vec<i32>, target: i32) -> Vec<i32> {
    let mut seen = std::collections::HashMap::new();
    for (i, &x) in nums.iter().enumerate() {
        if let Some(&j) = seen.get(&(target - x)) {
            return vec![j as i32, i as i32];
        }
        seen.insert(x, i);
    }
    vec![]
}`,
  swift: `func twoSum(_ nums: [Int], _ target: Int) -> [Int] {
    var seen = [Int: Int]()
    for (i, x) in nums.enumerated() {
        if let j = seen[target - x] { return [j, i] }
        seen[x] = i
    }
    return []
}`,
  kotlin: `fun twoSum(nums: IntArray, target: Int): IntArray {
    val seen = HashMap<Int, Int>()
    for (i in nums.indices) {
        val diff = target - nums[i]
        seen[diff]?.let { return intArrayOf(it, i) }
        seen[nums[i]] = i
    }
    return intArrayOf()
}`,
  dart: `List<int> twoSum(List<int> nums, int target) {
  final seen = <int, int>{};
  for (var i = 0; i < nums.length; i++) {
    final diff = target - nums[i];
    if (seen.containsKey(diff)) return [seen[diff]!, i];
    seen[nums[i]] = i;
  }
  return [];
}`,
  php: `function twoSum($nums, $target) {
    $seen = [];
    foreach ($nums as $i => $x) {
        $diff = $target - $x;
        if (isset($seen[$diff])) return [$seen[$diff], $i];
        $seen[$x] = $i;
    }
    return [];
}`,
  ruby: `def two_sum(nums, target)
  seen = {}
  nums.each_with_index do |x, i|
    diff = target - x
    return [seen[diff], i] if seen.key?(diff)
    seen[x] = i
  end
  []
end`,
  scala: `def twoSum(nums: Array[Int], target: Int): Array[Int] = {
  val seen = scala.collection.mutable.HashMap[Int, Int]()
  for (i <- nums.indices) {
    val diff = target - nums(i)
    if (seen.contains(diff)) return Array(seen(diff), i)
    seen(nums(i)) = i
  }
  Array()
}`,
  racket: `(define (two-sum nums target)
  (let loop ([xs nums] [i 0] [seen (hash)])
    (if (null? xs) '()
        (let* ([x (car xs)] [diff (- target x)])
          (if (hash-has-key? seen diff)
              (list (hash-ref seen diff) i)
              (loop (cdr xs) (+ i 1) (hash-set seen x i)))))))`,
  erlang: `two_sum(Nums, Target) ->
    two_sum(Nums, Target, 0, #{}).
two_sum([X | Xs], Target, I, Seen) ->
    Diff = Target - X,
    case maps:find(Diff, Seen) of
        {ok, J} -> [J, I];
        error -> two_sum(Xs, Target, I + 1, Seen#{X => I})
    end.`,
  elixir: `def two_sum(nums, target) do
  Enum.reduce_while(Enum.with_index(nums), %{}, fn {x, i}, seen ->
    case Map.get(seen, target - x) do
      nil -> {:cont, Map.put(seen, x, i)}
      j -> {:halt, [j, i]}
    end
  end)
end`,
};

const PRESET_SNIPPETS_BY_ID: Readonly<Record<string, SnippetMap>> = {
  'preset-two-sum': TWO_SUM_SNIPPETS,
  'preset-bubble-sort': BUBBLE_SORT_SNIPPETS,
  'preset-quick-sort': QUICK_SORT_SNIPPETS,
  'preset-binary-search': BINARY_SEARCH_SNIPPETS,
  'preset-lis': LIS_SNIPPETS,
  'preset-bfs': BFS_SNIPPETS,
  'preset-dfs': DFS_SNIPPETS,
  'preset-dijkstra': DIJKSTRA_SNIPPETS,
  'preset-heap': HEAP_SNIPPETS,
  'preset-kmp': KMP_SNIPPETS,
  'preset-stack': STACK_SNIPPETS,
  'preset-queue': QUEUE_SNIPPETS,
  'preset-trie': TRIE_SNIPPETS,
  'preset-bst': BST_SNIPPETS,
  'preset-linked-list': LINKED_LIST_SNIPPETS,
  'preset-bitmask': BITMASK_SNIPPETS,
};

export function getPresetCodeForLanguage(
  preset: AlgorithmPreset,
  lang: LanguageId,
): string {
  const map = PRESET_SNIPPETS_BY_ID[preset.id];
  if (map !== undefined) {
    return map[lang];
  }
  return preset.codeSnippet;
}
