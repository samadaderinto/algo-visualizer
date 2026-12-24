import type { LanguageId } from '../types';

export type SnippetMap = Readonly<Record<LanguageId, string>>;

export const BUBBLE_SORT_SNIPPETS: SnippetMap = {
  python: `def bubble_sort(nums):
    n = len(nums)
    for i in range(n):
        for j in range(0, n - i - 1):
            if nums[j] > nums[j + 1]:
                nums[j], nums[j + 1] = nums[j + 1], nums[j]
    return nums`,
  javascript: `function bubbleSort(nums) {
  const n = nums.length;
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n - i - 1; j++) {
      if (nums[j] > nums[j + 1]) [nums[j], nums[j + 1]] = [nums[j + 1], nums[j]];
    }
  }
  return nums;
}`,
  typescript: `function bubbleSort(nums: number[]): number[] {
  const n = nums.length;
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n - i - 1; j++) {
      if (nums[j]! > nums[j + 1]!) {
        [nums[j], nums[j + 1]] = [nums[j + 1]!, nums[j]!];
      }
    }
  }
  return nums;
}`,
  cpp: `vector<int> bubbleSort(vector<int>& nums) {
    int n = nums.size();
    for (int i = 0; i < n; ++i)
        for (int j = 0; j < n - i - 1; ++j)
            if (nums[j] > nums[j + 1]) swap(nums[j], nums[j + 1]);
    return nums;
}`,
  c: `void bubbleSort(int* nums, int n) {
    for (int i = 0; i < n; i++) {
        for (int j = 0; j < n - i - 1; j++) {
            if (nums[j] > nums[j + 1]) {
                int tmp = nums[j]; nums[j] = nums[j + 1]; nums[j + 1] = tmp;
            }
        }
    }
}`,
  java: `public int[] bubbleSort(int[] nums) {
    int n = nums.length;
    for (int i = 0; i < n; i++) {
        for (int j = 0; j < n - i - 1; j++) {
            if (nums[j] > nums[j + 1]) {
                int t = nums[j]; nums[j] = nums[j + 1]; nums[j + 1] = t;
            }
        }
    }
    return nums;
}`,
  csharp: `public int[] BubbleSort(int[] nums) {
    int n = nums.Length;
    for (int i = 0; i < n; i++)
        for (int j = 0; j < n - i - 1; j++)
            if (nums[j] > nums[j + 1])
                (nums[j], nums[j + 1]) = (nums[j + 1], nums[j]);
    return nums;
}`,
  go: `func bubbleSort(nums []int) []int {
    n := len(nums)
    for i := 0; i < n; i++ {
        for j := 0; j < n-i-1; j++ {
            if nums[j] > nums[j+1] {
                nums[j], nums[j+1] = nums[j+1], nums[j]
            }
        }
    }
    return nums
}`,
  rust: `pub fn bubble_sort(mut nums: Vec<i32>) -> Vec<i32> {
    let n = nums.len();
    for i in 0..n {
        for j in 0..n.saturating_sub(i + 1) {
            if nums[j] > nums[j + 1] { nums.swap(j, j + 1); }
        }
    }
    nums
}`,
  swift: `func bubbleSort(_ nums: inout [Int]) -> [Int] {
    let n = nums.count
    for i in 0..<n {
        for j in 0..<(n - i - 1) {
            if nums[j] > nums[j + 1] { nums.swapAt(j, j + 1) }
        }
    }
    return nums
}`,
  kotlin: `fun bubbleSort(nums: IntArray): IntArray {
    val n = nums.size
    for (i in 0 until n) {
        for (j in 0 until n - i - 1) {
            if (nums[j] > nums[j + 1]) {
                val t = nums[j]; nums[j] = nums[j + 1]; nums[j + 1] = t
            }
        }
    }
    return nums
}`,
  dart: `List<int> bubbleSort(List<int> nums) {
  final n = nums.length;
  for (var i = 0; i < n; i++) {
    for (var j = 0; j < n - i - 1; j++) {
      if (nums[j] > nums[j + 1]) {
        final t = nums[j]; nums[j] = nums[j + 1]; nums[j + 1] = t;
      }
    }
  }
  return nums;
}`,
  php: `function bubbleSort($nums) {
    $n = count($nums);
    for ($i = 0; $i < $n; $i++) {
        for ($j = 0; $j < $n - $i - 1; $j++) {
            if ($nums[$j] > $nums[$j + 1]) {
                [$nums[$j], $nums[$j + 1]] = [$nums[$j + 1], $nums[$j]];
            }
        }
    }
    return $nums;
}`,
  ruby: `def bubble_sort(nums)
  n = nums.length
  (0...n).each do |i|
    (0...(n - i - 1)).each do |j|
      nums[j], nums[j + 1] = nums[j + 1], nums[j] if nums[j] > nums[j + 1]
    end
  end
  nums
end`,
  scala: `def bubbleSort(nums: Array[Int]): Array[Int] = {
  val n = nums.length
  for (i <- 0 until n; j <- 0 until n - i - 1) {
    if (nums(j) > nums(j + 1)) {
      val t = nums(j); nums(j) = nums(j + 1); nums(j + 1) = t
    }
  }
  nums
}`,
  racket: `(define (bubble-pass xs)
  (match xs
    [(list a b rest ...)
     (if (> a b) (cons b (bubble-pass (cons a rest)))
         (cons a (bubble-pass (cons b rest))))]
    [_ xs]))
(define (bubble-sort xs)
  (for/fold ([acc xs]) ([_ (in-range (length xs))]) (bubble-pass acc)))`,
  erlang: `bubble_sort(L) -> bubble_sort(L, length(L)).
bubble_sort(L, 0) -> L;
bubble_sort(L, N) -> bubble_sort(pass(L), N - 1).
pass([A, B | T]) when A > B -> [B | pass([A | T])];
pass([A | T]) -> [A | pass(T)];
pass([]) -> [].`,
  elixir: `def bubble_sort(list) do
  Enum.reduce(1..length(list), list, fn _, acc -> pass(acc) end)
end
defp pass([a, b | t]) when a > b, do: [b | pass([a | t])]
defp pass([a | t]), do: [a | pass(t)]
defp pass([]), do: []`,
};

export const BINARY_SEARCH_SNIPPETS: SnippetMap = {
  python: `def binary_search(nums, target):
    left, right = 0, len(nums) - 1
    while left <= right:
        mid = (left + right) // 2
        if nums[mid] == target:
            return mid
        elif nums[mid] < target:
            left = mid + 1
        else:
            right = mid - 1
    return -1`,
  javascript: `function binarySearch(nums, target) {
  let left = 0, right = nums.length - 1;
  while (left <= right) {
    const mid = Math.floor((left + right) / 2);
    if (nums[mid] === target) return mid;
    if (nums[mid] < target) left = mid + 1;
    else right = mid - 1;
  }
  return -1;
}`,
  typescript: `function binarySearch(nums: number[], target: number): number {
  let left = 0, right = nums.length - 1;
  while (left <= right) {
    const mid = (left + right) >> 1;
    if (nums[mid] === target) return mid;
    if (nums[mid]! < target) left = mid + 1;
    else right = mid - 1;
  }
  return -1;
}`,
  cpp: `int search(vector<int>& nums, int target) {
    int left = 0, right = (int)nums.size() - 1;
    while (left <= right) {
        int mid = left + (right - left) / 2;
        if (nums[mid] == target) return mid;
        if (nums[mid] < target) left = mid + 1;
        else right = mid - 1;
    }
    return -1;
}`,
  c: `int search(int* nums, int n, int target) {
    int left = 0, right = n - 1;
    while (left <= right) {
        int mid = left + (right - left) / 2;
        if (nums[mid] == target) return mid;
        if (nums[mid] < target) left = mid + 1;
        else right = mid - 1;
    }
    return -1;
}`,
  java: `public int search(int[] nums, int target) {
    int left = 0, right = nums.length - 1;
    while (left <= right) {
        int mid = left + (right - left) / 2;
        if (nums[mid] == target) return mid;
        if (nums[mid] < target) left = mid + 1;
        else right = mid - 1;
    }
    return -1;
}`,
  csharp: `public int Search(int[] nums, int target) {
    int left = 0, right = nums.Length - 1;
    while (left <= right) {
        int mid = left + (right - left) / 2;
        if (nums[mid] == target) return mid;
        if (nums[mid] < target) left = mid + 1;
        else right = mid - 1;
    }
    return -1;
}`,
  go: `func search(nums []int, target int) int {
    left, right := 0, len(nums)-1
    for left <= right {
        mid := left + (right-left)/2
        if nums[mid] == target { return mid }
        if nums[mid] < target { left = mid + 1 } else { right = mid - 1 }
    }
    return -1
}`,
  rust: `pub fn search(nums: Vec<i32>, target: i32) -> i32 {
    let (mut l, mut r) = (0isize, nums.len() as isize - 1);
    while l <= r {
        let mid = l + (r - l) / 2;
        match nums[mid as usize].cmp(&target) {
            std::cmp::Ordering::Equal => return mid as i32,
            std::cmp::Ordering::Less => l = mid + 1,
            std::cmp::Ordering::Greater => r = mid - 1,
        }
    }
    -1
}`,
  swift: `func search(_ nums: [Int], _ target: Int) -> Int {
    var left = 0, right = nums.count - 1
    while left <= right {
        let mid = left + (right - left) / 2
        if nums[mid] == target { return mid }
        if nums[mid] < target { left = mid + 1 } else { right = mid - 1 }
    }
    return -1
}`,
  kotlin: `fun search(nums: IntArray, target: Int): Int {
    var left = 0; var right = nums.size - 1
    while (left <= right) {
        val mid = left + (right - left) / 2
        when {
            nums[mid] == target -> return mid
            nums[mid] < target -> left = mid + 1
            else -> right = mid - 1
        }
    }
    return -1
}`,
  dart: `int search(List<int> nums, int target) {
  var left = 0, right = nums.length - 1;
  while (left <= right) {
    final mid = left + ((right - left) >> 1);
    if (nums[mid] == target) return mid;
    if (nums[mid] < target) left = mid + 1;
    else right = mid - 1;
  }
  return -1;
}`,
  php: `function search($nums, $target) {
    $left = 0; $right = count($nums) - 1;
    while ($left <= $right) {
        $mid = intdiv($left + $right, 2);
        if ($nums[$mid] === $target) return $mid;
        if ($nums[$mid] < $target) $left = $mid + 1;
        else $right = $mid - 1;
    }
    return -1;
}`,
  ruby: `def search(nums, target)
  left, right = 0, nums.length - 1
  while left <= right
    mid = (left + right) / 2
    return mid if nums[mid] == target
    nums[mid] < target ? left = mid + 1 : right = mid - 1
  end
  -1
end`,
  scala: `def search(nums: Array[Int], target: Int): Int = {
  var (l, r) = (0, nums.length - 1)
  while (l <= r) {
    val mid = l + (r - l) / 2
    if (nums(mid) == target) return mid
    if (nums(mid) < target) l = mid + 1 else r = mid - 1
  }
  -1
}`,
  racket: `(define (binary-search vec target)
  (let loop ([l 0] [r (- (vector-length vec) 1)])
    (if (> l r) -1
        (let* ([mid (quotient (+ l r) 2)] [v (vector-ref vec mid)])
          (cond [(= v target) mid]
                [(< v target) (loop (+ mid 1) r)]
                [else (loop l (- mid 1))])))))`,
  erlang: `search(Tuple, Target) -> search(Tuple, Target, 1, tuple_size(Tuple)).
search(_, _, L, R) when L > R -> -1;
search(T, Target, L, R) ->
    Mid = (L + R) div 2,
    V = element(Mid, T),
    if V == Target -> Mid - 1;
       V < Target -> search(T, Target, Mid + 1, R);
       true -> search(T, Target, L, Mid - 1)
    end.`,
  elixir: `def search(tuple, target), do: do_search(tuple, target, 0, tuple_size(tuple) - 1)
defp do_search(_, _, l, r) when l > r, do: -1
defp do_search(t, target, l, r) do
  mid = div(l + r, 2)
  v = elem(t, mid)
  cond do
    v == target -> mid
    v < target -> do_search(t, target, mid + 1, r)
    true -> do_search(t, target, l, mid - 1)
  end
end`,
};

export const QUICK_SORT_SNIPPETS: SnippetMap = {
  python: `def quick_sort(nums, lo, hi):
    if lo >= hi:
        return
    pivot = nums[hi]
    i = lo
    for j in range(lo, hi):
        if nums[j] <= pivot:
            nums[i], nums[j] = nums[j], nums[i]
            i += 1
    nums[i], nums[hi] = nums[hi], nums[i]`,
  javascript: `function quickSort(nums, lo = 0, hi = nums.length - 1) {
  if (lo >= hi) return nums;
  const pivot = nums[hi];
  let i = lo;
  for (let j = lo; j < hi; j++) {
    if (nums[j] <= pivot) {
      [nums[i], nums[j]] = [nums[j], nums[i]];
      i++;
    }
  }
  [nums[i], nums[hi]] = [nums[hi], nums[i]];
  quickSort(nums, lo, i - 1);
  quickSort(nums, i + 1, hi);
  return nums;
}`,
  typescript: `function quickSort(nums: number[], lo = 0, hi = nums.length - 1): number[] {
  if (lo >= hi) return nums;
  const pivot = nums[hi]!;
  let i = lo;
  for (let j = lo; j < hi; j++) {
    if (nums[j]! <= pivot) {
      [nums[i], nums[j]] = [nums[j]!, nums[i]!];
      i++;
    }
  }
  [nums[i], nums[hi]] = [nums[hi]!, nums[i]!];
  quickSort(nums, lo, i - 1);
  quickSort(nums, i + 1, hi);
  return nums;
}`,
  cpp: `void quickSort(vector<int>& nums, int lo, int hi) {
    if (lo >= hi) return;
    int pivot = nums[hi], i = lo;
    for (int j = lo; j < hi; ++j)
        if (nums[j] <= pivot) swap(nums[i++], nums[j]);
    swap(nums[i], nums[hi]);
    quickSort(nums, lo, i - 1);
    quickSort(nums, i + 1, hi);
}`,
  c: `void quickSort(int* nums, int lo, int hi) {
    if (lo >= hi) return;
    int pivot = nums[hi], i = lo;
    for (int j = lo; j < hi; j++) {
        if (nums[j] <= pivot) {
            int t = nums[i]; nums[i] = nums[j]; nums[j] = t; i++;
        }
    }
    int t = nums[i]; nums[i] = nums[hi]; nums[hi] = t;
    quickSort(nums, lo, i - 1);
    quickSort(nums, i + 1, hi);
}`,
  java: `public void quickSort(int[] nums, int lo, int hi) {
    if (lo >= hi) return;
    int pivot = nums[hi], i = lo;
    for (int j = lo; j < hi; j++) {
        if (nums[j] <= pivot) {
            int t = nums[i]; nums[i] = nums[j]; nums[j] = t; i++;
        }
    }
    int t = nums[i]; nums[i] = nums[hi]; nums[hi] = t;
    quickSort(nums, lo, i - 1);
    quickSort(nums, i + 1, hi);
}`,
  csharp: `public void QuickSort(int[] nums, int lo, int hi) {
    if (lo >= hi) return;
    int pivot = nums[hi], i = lo;
    for (int j = lo; j < hi; j++)
        if (nums[j] <= pivot) (nums[i], nums[j]) = (nums[j], nums[i++]);
    (nums[i], nums[hi]) = (nums[hi], nums[i]);
    QuickSort(nums, lo, i - 1);
    QuickSort(nums, i + 1, hi);
}`,
  go: `func quickSort(nums []int, lo, hi int) {
    if lo >= hi { return }
    pivot, i := nums[hi], lo
    for j := lo; j < hi; j++ {
        if nums[j] <= pivot {
            nums[i], nums[j] = nums[j], nums[i]
            i++
        }
    }
    nums[i], nums[hi] = nums[hi], nums[i]
    quickSort(nums, lo, i-1)
    quickSort(nums, i+1, hi)
}`,
  rust: `pub fn quick_sort(nums: &mut [i32]) {
    if nums.len() <= 1 { return; }
    let hi = nums.len() - 1;
    let mut i = 0;
    for j in 0..hi {
        if nums[j] <= nums[hi] { nums.swap(i, j); i += 1; }
    }
    nums.swap(i, hi);
    quick_sort(&mut nums[..i]);
    quick_sort(&mut nums[i + 1..]);
}`,
  swift: `func quickSort(_ nums: inout [Int], _ lo: Int, _ hi: Int) {
    guard lo < hi else { return }
    let pivot = nums[hi]; var i = lo
    for j in lo..<hi where nums[j] <= pivot {
        nums.swapAt(i, j); i += 1
    }
    nums.swapAt(i, hi)
    quickSort(&nums, lo, i - 1)
    quickSort(&nums, i + 1, hi)
}`,
  kotlin: `fun quickSort(nums: IntArray, lo: Int, hi: Int) {
    if (lo >= hi) return
    val pivot = nums[hi]; var i = lo
    for (j in lo until hi) {
        if (nums[j] <= pivot) {
            val t = nums[i]; nums[i] = nums[j]; nums[j] = t; i++
        }
    }
    val t = nums[i]; nums[i] = nums[hi]; nums[hi] = t
    quickSort(nums, lo, i - 1)
    quickSort(nums, i + 1, hi)
}`,
  dart: `void quickSort(List<int> nums, int lo, int hi) {
  if (lo >= hi) return;
  final pivot = nums[hi]; var i = lo;
  for (var j = lo; j < hi; j++) {
    if (nums[j] <= pivot) {
      final t = nums[i]; nums[i] = nums[j]; nums[j] = t; i++;
    }
  }
  final t = nums[i]; nums[i] = nums[hi]; nums[hi] = t;
  quickSort(nums, lo, i - 1);
  quickSort(nums, i + 1, hi);
}`,
  php: `function quickSort(&$nums, $lo, $hi) {
    if ($lo >= $hi) return;
    $pivot = $nums[$hi]; $i = $lo;
    for ($j = $lo; $j < $hi; $j++) {
        if ($nums[$j] <= $pivot) {
            [$nums[$i], $nums[$j]] = [$nums[$j], $nums[$i]]; $i++;
        }
    }
    [$nums[$i], $nums[$hi]] = [$nums[$hi], $nums[$i]];
    quickSort($nums, $lo, $i - 1);
    quickSort($nums, $i + 1, $hi);
}`,
  ruby: `def quick_sort(nums, lo = 0, hi = nums.length - 1)
  return nums if lo >= hi
  pivot, i = nums[hi], lo
  (lo...hi).each do |j|
    if nums[j] <= pivot
      nums[i], nums[j] = nums[j], nums[i]; i += 1
    end
  end
  nums[i], nums[hi] = nums[hi], nums[i]
  quick_sort(nums, lo, i - 1); quick_sort(nums, i + 1, hi)
end`,
  scala: `def quickSort(nums: Array[Int], lo: Int, hi: Int): Unit = {
  if (lo >= hi) return
  val pivot = nums(hi); var i = lo
  for (j <- lo until hi if nums(j) <= pivot) {
    val t = nums(i); nums(i) = nums(j); nums(j) = t; i += 1
  }
  val t = nums(i); nums(i) = nums(hi); nums(hi) = t
  quickSort(nums, lo, i - 1); quickSort(nums, i + 1, hi)
}`,
  racket: `(define (quick-sort xs)
  (match xs
    ['() '()]
    [(cons p rest)
     (append (quick-sort (filter (λ (x) (<= x p)) rest))
             (list p)
             (quick-sort (filter (λ (x) (> x p)) rest)))]))`,
  erlang: `quick_sort([]) -> [];
quick_sort([P | T]) ->
    quick_sort([X || X <- T, X =< P]) ++ [P] ++ quick_sort([X || X <- T, X > P]).`,
  elixir: `def quick_sort([]), do: []
def quick_sort([p | t]) do
  quick_sort(for x <- t, x <= p, do: x) ++ [p] ++ quick_sort(for x <- t, x > p, do: x)
end`,
};

export const LIS_SNIPPETS: SnippetMap = {
  python: `def length_of_lis(nums):
    dp = [1] * len(nums)
    for i in range(len(nums)):
        for j in range(i):
            if nums[j] < nums[i]:
                dp[i] = max(dp[i], dp[j] + 1)
    return max(dp)`,
  javascript: `function lengthOfLIS(nums) {
  const dp = new Array(nums.length).fill(1);
  for (let i = 0; i < nums.length; i++) {
    for (let j = 0; j < i; j++) {
      if (nums[j] < nums[i]) dp[i] = Math.max(dp[i], dp[j] + 1);
    }
  }
  return Math.max(...dp);
}`,
  typescript: `function lengthOfLIS(nums: number[]): number {
  const dp = new Array<number>(nums.length).fill(1);
  for (let i = 0; i < nums.length; i++) {
    for (let j = 0; j < i; j++) {
      if (nums[j]! < nums[i]!) dp[i] = Math.max(dp[i]!, dp[j]! + 1);
    }
  }
  return Math.max(...dp);
}`,
  cpp: `int lengthOfLIS(vector<int>& nums) {
    vector<int> dp(nums.size(), 1);
    for (int i = 0; i < (int)nums.size(); ++i)
        for (int j = 0; j < i; ++j)
            if (nums[j] < nums[i]) dp[i] = max(dp[i], dp[j] + 1);
    return *max_element(dp.begin(), dp.end());
}`,
  c: `int lengthOfLIS(int* nums, int n) {
    int dp[n], ans = 1;
    for (int i = 0; i < n; i++) {
        dp[i] = 1;
        for (int j = 0; j < i; j++)
            if (nums[j] < nums[i] && dp[j] + 1 > dp[i]) dp[i] = dp[j] + 1;
        if (dp[i] > ans) ans = dp[i];
    }
    return ans;
}`,
  java: `public int lengthOfLIS(int[] nums) {
    int[] dp = new int[nums.length];
    Arrays.fill(dp, 1);
    int ans = 1;
    for (int i = 0; i < nums.length; i++) {
        for (int j = 0; j < i; j++)
            if (nums[j] < nums[i]) dp[i] = Math.max(dp[i], dp[j] + 1);
        ans = Math.max(ans, dp[i]);
    }
    return ans;
}`,
  csharp: `public int LengthOfLIS(int[] nums) {
    int[] dp = Enumerable.Repeat(1, nums.Length).ToArray();
    for (int i = 0; i < nums.Length; i++)
        for (int j = 0; j < i; j++)
            if (nums[j] < nums[i]) dp[i] = Math.Max(dp[i], dp[j] + 1);
    return dp.Max();
}`,
  go: `func lengthOfLIS(nums []int) int {
    dp := make([]int, len(nums))
    ans := 1
    for i := range nums {
        dp[i] = 1
        for j := 0; j < i; j++ {
            if nums[j] < nums[i] && dp[j]+1 > dp[i] { dp[i] = dp[j] + 1 }
        }
        if dp[i] > ans { ans = dp[i] }
    }
    return ans
}`,
  rust: `pub fn length_of_lis(nums: Vec<i32>) -> i32 {
    let mut dp = vec![1; nums.len()];
    for i in 0..nums.len() {
        for j in 0..i {
            if nums[j] < nums[i] { dp[i] = dp[i].max(dp[j] + 1); }
        }
    }
    *dp.iter().max().unwrap_or(&0)
}`,
  swift: `func lengthOfLIS(_ nums: [Int]) -> Int {
    var dp = Array(repeating: 1, count: nums.count)
    for i in 0..<nums.count {
        for j in 0..<i where nums[j] < nums[i] {
            dp[i] = max(dp[i], dp[j] + 1)
        }
    }
    return dp.max() ?? 0
}`,
  kotlin: `fun lengthOfLIS(nums: IntArray): Int {
    val dp = IntArray(nums.size) { 1 }
    for (i in nums.indices)
        for (j in 0 until i)
            if (nums[j] < nums[i]) dp[i] = maxOf(dp[i], dp[j] + 1)
    return dp.maxOrNull() ?: 0
}`,
  dart: `int lengthOfLIS(List<int> nums) {
  final dp = List<int>.filled(nums.length, 1);
  var ans = 1;
  for (var i = 0; i < nums.length; i++) {
    for (var j = 0; j < i; j++) {
      if (nums[j] < nums[i] && dp[j] + 1 > dp[i]) dp[i] = dp[j] + 1;
    }
    if (dp[i] > ans) ans = dp[i];
  }
  return ans;
}`,
  php: `function lengthOfLIS($nums) {
    $n = count($nums);
    $dp = array_fill(0, $n, 1);
    for ($i = 0; $i < $n; $i++)
        for ($j = 0; $j < $i; $j++)
            if ($nums[$j] < $nums[$i]) $dp[$i] = max($dp[$i], $dp[$j] + 1);
    return max($dp);
}`,
  ruby: `def length_of_lis(nums)
  dp = Array.new(nums.length, 1)
  nums.each_index do |i|
    (0...i).each { |j| dp[i] = [dp[i], dp[j] + 1].max if nums[j] < nums[i] }
  end
  dp.max || 0
end`,
  scala: `def lengthOfLIS(nums: Array[Int]): Int = {
  val dp = Array.fill(nums.length)(1)
  for (i <- nums.indices; j <- 0 until i if nums(j) < nums(i))
    dp(i) = math.max(dp(i), dp(j) + 1)
  dp.max
}`,
  racket: `(define (length-of-lis vec)
  (define n (vector-length vec))
  (define dp (make-vector n 1))
  (for ([i (in-range n)])
    (for ([j (in-range i)] #:when (< (vector-ref vec j) (vector-ref vec i)))
      (vector-set! dp i (max (vector-ref dp i) (+ 1 (vector-ref dp j))))))
  (apply max (vector->list dp)))`,
  erlang: `length_of_lis(Nums) ->
    lists:max(lists:foldl(fun(X, Acc) ->
        Best = lists:max([0 | [Len || {V, Len} <- Acc, V < X]]),
        [{X, Best + 1} | Acc]
    end, [], Nums)).`,
  elixir: `def length_of_lis(nums) do
  nums
  |> Enum.reduce([], fn x, acc ->
    best = acc |> Enum.filter(fn {v, _} -> v < x end) |> Enum.map(&elem(&1, 1)) |> Enum.max(fn -> 0 end)
    [{x, best + 1} | acc]
  end)
  |> Enum.map(&elem(&1, 1))
  |> Enum.max(fn -> 0 end)
end`,
};
