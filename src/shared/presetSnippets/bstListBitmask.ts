import type { SnippetMap } from './arrayAndSearch';

export const BST_SNIPPETS: SnippetMap = {
  python: `def search_bst(root, val):
    curr = root
    while curr:
        if curr.val == val:
            return curr
        elif val < curr.val:
            curr = curr.left
        else:
            curr = curr.right
    return None`,
  javascript: `function searchBST(root, val) {
  let curr = root;
  while (curr !== null) {
    if (curr.val === val) return curr;
    curr = val < curr.val ? curr.left : curr.right;
  }
  return null;
}`,
  typescript: `function searchBST(root: TreeNode | null, val: number): TreeNode | null {
  let curr = root;
  while (curr !== null) {
    if (curr.val === val) return curr;
    curr = val < curr.val ? curr.left : curr.right;
  }
  return null;
}`,
  cpp: `TreeNode* searchBST(TreeNode* root, int val) {
    TreeNode* curr = root;
    while (curr) {
        if (curr->val == val) return curr;
        curr = val < curr->val ? curr->left : curr->right;
    }
    return nullptr;
}`,
  c: `struct TreeNode* searchBST(struct TreeNode* root, int val) {
    struct TreeNode* curr = root;
    while (curr) {
        if (curr->val == val) return curr;
        curr = val < curr->val ? curr->left : curr->right;
    }
    return NULL;
}`,
  java: `public TreeNode searchBST(TreeNode root, int val) {
    TreeNode curr = root;
    while (curr != null) {
        if (curr.val == val) return curr;
        curr = val < curr.val ? curr.left : curr.right;
    }
    return null;
}`,
  csharp: `public TreeNode SearchBST(TreeNode root, int val) {
    var curr = root;
    while (curr != null) {
        if (curr.val == val) return curr;
        curr = val < curr.val ? curr.left : curr.right;
    }
    return null;
}`,
  go: `func searchBST(root *TreeNode, val int) *TreeNode {
    curr := root
    for curr != nil {
        if curr.Val == val { return curr }
        if val < curr.Val { curr = curr.Left } else { curr = curr.Right }
    }
    return nil
}`,
  rust: `pub fn search_bst(mut root: Option<Rc<RefCell<TreeNode>>>, val: i32) -> Option<Rc<RefCell<TreeNode>>> {
    while let Some(node) = root {
        let v = node.borrow().val;
        if v == val { return Some(node); }
        root = if val < v { node.borrow().left.clone() } else { node.borrow().right.clone() };
    }
    None
}`,
  swift: `func searchBST(_ root: TreeNode?, _ val: Int) -> TreeNode? {
    var curr = root
    while let node = curr {
        if node.val == val { return node }
        curr = val < node.val ? node.left : node.right
    }
    return nil
}`,
  kotlin: `fun searchBST(root: TreeNode?, ` + '`val`' + `: Int): TreeNode? {
    var curr = root
    while (curr != null) {
        if (curr.` + '`val`' + ` == ` + '`val`' + `) return curr
        curr = if (` + '`val`' + ` < curr.` + '`val`' + `) curr.left else curr.right
    }
    return null
}`,
  dart: `TreeNode? searchBST(TreeNode? root, int val) {
  var curr = root;
  while (curr != null) {
    if (curr.val == val) return curr;
    curr = val < curr.val ? curr.left : curr.right;
  }
  return null;
}`,
  php: `function searchBST($root, $val) {
    $curr = $root;
    while ($curr !== null) {
        if ($curr->val === $val) return $curr;
        $curr = $val < $curr->val ? $curr->left : $curr->right;
    }
    return null;
}`,
  ruby: `def search_bst(root, val)
  curr = root
  while curr
    return curr if curr.val == val
    curr = val < curr.val ? curr.left : curr.right
  end
  nil
end`,
  scala: `def searchBST(root: TreeNode, ` + '`val`' + `: Int): TreeNode = {
  var curr = root
  while (curr != null) {
    if (curr.value == ` + '`val`' + `) return curr
    curr = if (` + '`val`' + ` < curr.value) curr.left else curr.right
  }
  null
}`,
  racket: `(define (search-bst root val)
  (cond [(not root) #f]
        [(= (tree-node-val root) val) root]
        [(< val (tree-node-val root)) (search-bst (tree-node-left root) val)]
        [else (search-bst (tree-node-right root) val)]))`,
  erlang: `search_bst(null, _) -> null;
search_bst({V, L, R} = Node, Val) ->
    if Val == V -> Node;
       Val < V -> search_bst(L, Val);
       true -> search_bst(R, Val)
    end.`,
  elixir: `def search_bst(nil, _), do: nil
def search_bst({v, l, r} = node, val) do
  cond do
    val == v -> node
    val < v -> search_bst(l, val)
    true -> search_bst(r, val)
  end
end`,
};

export const LINKED_LIST_SNIPPETS: SnippetMap = {
  python: `def reverse_list(head):
    prev = None
    curr = head
    while curr:
        nxt = curr.next
        curr.next = prev
        prev = curr
        curr = nxt
    return prev`,
  javascript: `function reverseList(head) {
  let prev = null, curr = head;
  while (curr !== null) {
    const nxt = curr.next;
    curr.next = prev;
    prev = curr;
    curr = nxt;
  }
  return prev;
}`,
  typescript: `function reverseList(head: ListNode | null): ListNode | null {
  let prev: ListNode | null = null, curr = head;
  while (curr !== null) {
    const nxt = curr.next;
    curr.next = prev;
    prev = curr;
    curr = nxt;
  }
  return prev;
}`,
  cpp: `ListNode* reverseList(ListNode* head) {
    ListNode *prev = nullptr, *curr = head;
    while (curr) {
        ListNode* nxt = curr->next;
        curr->next = prev;
        prev = curr;
        curr = nxt;
    }
    return prev;
}`,
  c: `struct ListNode* reverseList(struct ListNode* head) {
    struct ListNode *prev = NULL, *curr = head;
    while (curr) {
        struct ListNode* nxt = curr->next;
        curr->next = prev;
        prev = curr;
        curr = nxt;
    }
    return prev;
}`,
  java: `public ListNode reverseList(ListNode head) {
    ListNode prev = null, curr = head;
    while (curr != null) {
        ListNode nxt = curr.next;
        curr.next = prev;
        prev = curr;
        curr = nxt;
    }
    return prev;
}`,
  csharp: `public ListNode ReverseList(ListNode head) {
    ListNode prev = null, curr = head;
    while (curr != null) {
        var nxt = curr.next;
        curr.next = prev;
        prev = curr;
        curr = nxt;
    }
    return prev;
}`,
  go: `func reverseList(head *ListNode) *ListNode {
    var prev *ListNode
    curr := head
    for curr != nil {
        nxt := curr.Next
        curr.Next = prev
        prev = curr
        curr = nxt
    }
    return prev
}`,
  rust: `pub fn reverse_list(mut head: Option<Box<ListNode>>) -> Option<Box<ListNode>> {
    let mut prev = None;
    while let Some(mut node) = head {
        head = node.next.take();
        node.next = prev;
        prev = Some(node);
    }
    prev
}`,
  swift: `func reverseList(_ head: ListNode?) -> ListNode? {
    var prev: ListNode? = nil, curr = head
    while let node = curr {
        let nxt = node.next
        node.next = prev
        prev = node
        curr = nxt
    }
    return prev
}`,
  kotlin: `fun reverseList(head: ListNode?): ListNode? {
    var prev: ListNode? = null; var curr = head
    while (curr != null) {
        val nxt = curr.next
        curr.next = prev
        prev = curr
        curr = nxt
    }
    return prev
}`,
  dart: `ListNode? reverseList(ListNode? head) {
  ListNode? prev, curr = head;
  while (curr != null) {
    final nxt = curr.next;
    curr.next = prev;
    prev = curr;
    curr = nxt;
  }
  return prev;
}`,
  php: `function reverseList($head) {
    $prev = null; $curr = $head;
    while ($curr !== null) {
        $nxt = $curr->next;
        $curr->next = $prev;
        $prev = $curr;
        $curr = $nxt;
    }
    return $prev;
}`,
  ruby: `def reverse_list(head)
  prev, curr = nil, head
  while curr
    nxt = curr.next
    curr.next = prev
    prev, curr = curr, nxt
  end
  prev
end`,
  scala: `def reverseList(head: ListNode): ListNode = {
  var prev: ListNode = null; var curr = head
  while (curr != null) {
    val nxt = curr.next
    curr.next = prev
    prev = curr
    curr = nxt
  }
  prev
}`,
  racket: `(define (reverse-list xs)
  (let loop ([curr xs] [prev '()])
    (if (null? curr) prev (loop (cdr curr) (cons (car curr) prev)))))`,
  erlang: `reverse_list(List) -> reverse_list(List, []).
reverse_list([], Prev) -> Prev;
reverse_list([H | T], Prev) -> reverse_list(T, [H | Prev]).`,
  elixir: `def reverse_list(list), do: do_rev(list, [])
defp do_rev([], prev), do: prev
defp do_rev([h | t], prev), do: do_rev(t, [h | prev])`,
};

export const BITMASK_SNIPPETS: SnippetMap = {
  python: `def subsets_bitmask(nums):
    n = len(nums)
    res = []
    for mask in range(1 << n):
        sub = [nums[i] for i in range(n) if mask & (1 << i)]
        res.append(sub)
    return res`,
  javascript: `function subsetsBitmask(nums) {
  const n = nums.length, res = [];
  for (let mask = 0; mask < (1 << n); mask++) {
    const sub = [];
    for (let i = 0; i < n; i++) if (mask & (1 << i)) sub.push(nums[i]);
    res.push(sub);
  }
  return res;
}`,
  typescript: `function subsetsBitmask(nums: number[]): number[][] {
  const n = nums.length, res: number[][] = [];
  for (let mask = 0; mask < (1 << n); mask++) {
    const sub: number[] = [];
    for (let i = 0; i < n; i++) if (mask & (1 << i)) sub.push(nums[i]!);
    res.push(sub);
  }
  return res;
}`,
  cpp: `vector<vector<int>> subsets(vector<int>& nums) {
    int n = nums.size();
    vector<vector<int>> res;
    for (int mask = 0; mask < (1 << n); ++mask) {
        vector<int> sub;
        for (int i = 0; i < n; ++i)
            if (mask & (1 << i)) sub.push_back(nums[i]);
        res.push_back(sub);
    }
    return res;
}`,
  c: `void subsets(int* nums, int n) {
    for (int mask = 0; mask < (1 << n); mask++) {
        for (int i = 0; i < n; i++)
            if (mask & (1 << i)) printf("%d ", nums[i]);
        printf("\\n");
    }
}`,
  java: `public List<List<Integer>> subsets(int[] nums) {
    int n = nums.length;
    List<List<Integer>> res = new ArrayList<>();
    for (int mask = 0; mask < (1 << n); mask++) {
        List<Integer> sub = new ArrayList<>();
        for (int i = 0; i < n; i++)
            if ((mask & (1 << i)) != 0) sub.add(nums[i]);
        res.add(sub);
    }
    return res;
}`,
  csharp: `public IList<IList<int>> Subsets(int[] nums) {
    int n = nums.Length;
    var res = new List<IList<int>>();
    for (int mask = 0; mask < (1 << n); mask++) {
        var sub = new List<int>();
        for (int i = 0; i < n; i++)
            if ((mask & (1 << i)) != 0) sub.Add(nums[i]);
        res.Add(sub);
    }
    return res;
}`,
  go: `func subsets(nums []int) [][]int {
    n := len(nums)
    var res [][]int
    for mask := 0; mask < (1 << n); mask++ {
        var sub []int
        for i := 0; i < n; i++ {
            if mask&(1<<i) != 0 { sub = append(sub, nums[i]) }
        }
        res = append(res, sub)
    }
    return res
}`,
  rust: `pub fn subsets(nums: Vec<i32>) -> Vec<Vec<i32>> {
    let n = nums.len();
    (0..(1 << n))
        .map(|mask| (0..n).filter(|&i| mask & (1 << i) != 0).map(|i| nums[i]).collect())
        .collect()
}`,
  swift: `func subsets(_ nums: [Int]) -> [[Int]] {
    let n = nums.count
    return (0..<(1 << n)).map { mask in
        (0..<n).compactMap { (mask & (1 << $0)) != 0 ? nums[$0] : nil }
    }
}`,
  kotlin: `fun subsets(nums: IntArray): List<List<Int>> {
    val n = nums.size
    return (0 until (1 shl n)).map { mask ->
        (0 until n).filter { (mask and (1 shl it)) != 0 }.map { nums[it] }
    }
}`,
  dart: `List<List<int>> subsets(List<int> nums) {
  final n = nums.length, res = <List<int>>[];
  for (var mask = 0; mask < (1 << n); mask++) {
    res.add([for (var i = 0; i < n; i++) if ((mask & (1 << i)) != 0) nums[i]]);
  }
  return res;
}`,
  php: `function subsets($nums) {
    $n = count($nums); $res = [];
    for ($mask = 0; $mask < (1 << $n); $mask++) {
        $sub = [];
        for ($i = 0; $i < $n; $i++) if ($mask & (1 << $i)) $sub[] = $nums[$i];
        $res[] = $sub;
    }
    return $res;
}`,
  ruby: `def subsets(nums)
  n = nums.length
  (0...(1 << n)).map { |mask| (0...n).select { |i| (mask & (1 << i)) != 0 }.map { |i| nums[i] } }
end`,
  scala: `def subsets(nums: Array[Int]): List[List[Int]] = {
  val n = nums.length
  (0 until (1 << n)).map(mask => (0 until n).filter(i => (mask & (1 << i)) != 0).map(nums).toList).toList
}`,
  racket: `(define (subsets-bitmask vec)
  (define n (vector-length vec))
  (for/list ([mask (in-range (arithmetic-shift 1 n))])
    (for/list ([i (in-range n)] #:when (bitwise-bit-set? mask i))
      (vector-ref vec i))))`,
  erlang: `subsets(Nums) ->
    N = length(Nums),
    T = list_to_tuple(Nums),
    [[element(I + 1, T) || I <- lists:seq(0, N - 1), (Mask band (1 bsl I)) =/= 0]
     || Mask <- lists:seq(0, (1 bsl N) - 1)].`,
  elixir: `def subsets(nums) do
  n = length(nums)
  t = List.to_tuple(nums)
  for mask <- 0..((1 <<< n) - 1) do
    for i <- 0..(n - 1), (mask &&& (1 <<< i)) != 0, do: elem(t, i)
  end
end`,
};
