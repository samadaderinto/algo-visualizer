import type { SnippetMap } from './arrayAndSearch';

export const KMP_SNIPPETS: SnippetMap = {
  python: `def kmp_search(text, pattern):
    lps = [0] * len(pattern)
    j = 0
    for i in range(1, len(pattern)):
        while j > 0 and pattern[i] != pattern[j]:
            j = lps[j - 1]
        if pattern[i] == pattern[j]:
            j += 1
            lps[i] = j
    return lps`,
  javascript: `function buildLPS(pattern) {
  const lps = new Array(pattern.length).fill(0);
  let j = 0;
  for (let i = 1; i < pattern.length; i++) {
    while (j > 0 && pattern[i] !== pattern[j]) j = lps[j - 1];
    if (pattern[i] === pattern[j]) lps[i] = ++j;
  }
  return lps;
}`,
  typescript: `function buildLPS(pattern: string): number[] {
  const lps = new Array<number>(pattern.length).fill(0);
  let j = 0;
  for (let i = 1; i < pattern.length; i++) {
    while (j > 0 && pattern[i] !== pattern[j]) j = lps[j - 1]!;
    if (pattern[i] === pattern[j]) lps[i] = ++j;
  }
  return lps;
}`,
  cpp: `vector<int> buildLPS(const string& pat) {
    vector<int> lps(pat.size(), 0);
    for (int i = 1, j = 0; i < (int)pat.size(); ++i) {
        while (j > 0 && pat[i] != pat[j]) j = lps[j - 1];
        if (pat[i] == pat[j]) lps[i] = ++j;
    }
    return lps;
}`,
  c: `void buildLPS(const char* pat, int m, int* lps) {
    lps[0] = 0;
    for (int i = 1, j = 0; i < m; i++) {
        while (j > 0 && pat[i] != pat[j]) j = lps[j - 1];
        if (pat[i] == pat[j]) j++;
        lps[i] = j;
    }
}`,
  java: `public int[] buildLPS(String pat) {
    int[] lps = new int[pat.length()];
    for (int i = 1, j = 0; i < pat.length(); i++) {
        while (j > 0 && pat.charAt(i) != pat.charAt(j)) j = lps[j - 1];
        if (pat.charAt(i) == pat.charAt(j)) lps[i] = ++j;
    }
    return lps;
}`,
  csharp: `public int[] BuildLPS(string pat) {
    int[] lps = new int[pat.Length];
    for (int i = 1, j = 0; i < pat.Length; i++) {
        while (j > 0 && pat[i] != pat[j]) j = lps[j - 1];
        if (pat[i] == pat[j]) lps[i] = ++j;
    }
    return lps;
}`,
  go: `func buildLPS(pat string) []int {
    lps := make([]int, len(pat))
    for i, j := 1, 0; i < len(pat); i++ {
        for j > 0 && pat[i] != pat[j] { j = lps[j-1] }
        if pat[i] == pat[j] { j++; lps[i] = j }
    }
    return lps
}`,
  rust: `pub fn build_lps(pat: &[u8]) -> Vec<usize> {
    let mut lps = vec![0; pat.len()];
    let mut j = 0;
    for i in 1..pat.len() {
        while j > 0 && pat[i] != pat[j] { j = lps[j - 1]; }
        if pat[i] == pat[j] { j += 1; lps[i] = j; }
    }
    lps
}`,
  swift: `func buildLPS(_ pat: [Character]) -> [Int] {
    var lps = Array(repeating: 0, count: pat.count), j = 0
    for i in 1..<pat.count {
        while j > 0 && pat[i] != pat[j] { j = lps[j - 1] }
        if pat[i] == pat[j] { j += 1; lps[i] = j }
    }
    return lps
}`,
  kotlin: `fun buildLPS(pat: String): IntArray {
    val lps = IntArray(pat.length); var j = 0
    for (i in 1 until pat.length) {
        while (j > 0 && pat[i] != pat[j]) j = lps[j - 1]
        if (pat[i] == pat[j]) lps[i] = ++j
    }
    return lps
}`,
  dart: `List<int> buildLPS(String pat) {
  final lps = List<int>.filled(pat.length, 0);
  for (var i = 1, j = 0; i < pat.length; i++) {
    while (j > 0 && pat[i] != pat[j]) j = lps[j - 1];
    if (pat[i] == pat[j]) lps[i] = ++j;
  }
  return lps;
}`,
  php: `function buildLPS($pat) {
    $m = strlen($pat); $lps = array_fill(0, $m, 0);
    for ($i = 1, $j = 0; $i < $m; $i++) {
        while ($j > 0 && $pat[$i] !== $pat[$j]) $j = $lps[$j - 1];
        if ($pat[$i] === $pat[$j]) $lps[$i] = ++$j;
    }
    return $lps;
}`,
  ruby: `def build_lps(pat)
  lps = Array.new(pat.length, 0); j = 0
  (1...pat.length).each do |i|
    j = lps[j - 1] while j > 0 && pat[i] != pat[j]
    if pat[i] == pat[j] then j += 1; lps[i] = j end
  end
  lps
end`,
  scala: `def buildLPS(pat: String): Array[Int] = {
  val lps = Array.fill(pat.length)(0); var j = 0
  for (i <- 1 until pat.length) {
    while (j > 0 && pat(i) != pat(j)) j = lps(j - 1)
    if (pat(i) == pat(j)) { j += 1; lps(i) = j }
  }
  lps
}`,
  racket: `(define (build-lps pat)
  (define m (string-length pat))
  (define lps (make-vector m 0))
  (let loop ([i 1] [j 0])
    (when (< i m)
      (define j2 (let inner ([k j]) (if (and (> k 0) (not (char=? (string-ref pat i) (string-ref pat k)))) (inner (vector-ref lps (- k 1))) k)))
      (define j3 (if (char=? (string-ref pat i) (string-ref pat j2)) (+ j2 1) j2))
      (vector-set! lps i j3)
      (loop (+ i 1) j3)))
  lps)`,
  erlang: `build_lps(Pat) -> build_lps(list_to_tuple(Pat), 2, 0, #{1 => 0}).
build_lps(P, I, _, LPS) when I > tuple_size(P) -> LPS;
build_lps(P, I, J, LPS) ->
    J2 = fallback(P, I, J, LPS),
    J3 = case element(I, P) == element(J2 + 1, P) of true -> J2 + 1; false -> J2 end,
    build_lps(P, I + 1, J3, LPS#{I => J3}).
fallback(P, I, J, LPS) when J > 0, element(I, P) =/= element(J + 1, P) ->
    fallback(P, I, maps:get(J, LPS), LPS);
fallback(_, _, J, _) -> J.`,
  elixir: `def build_lps(pat) do
  chars = String.graphemes(pat) |> List.to_tuple()
  Enum.reduce(1..(tuple_size(chars) - 1), {0, %{0 => 0}}, fn i, {j, lps} ->
    j2 = Stream.iterate(j, &lps[&1 - 1]) |> Enum.find(fn k -> k == 0 or elem(chars, i) == elem(chars, k) end)
    j3 = if elem(chars, i) == elem(chars, j2), do: j2 + 1, else: j2
    {j3, Map.put(lps, i, j3)}
  end) |> elem(1)
end`,
};

export const STACK_SNIPPETS: SnippetMap = {
  python: `def valid_parentheses(s):
    stack = []
    pairs = {')': '(', ']': '['}
    for ch in s:
        if ch in '([':
            stack.append(ch)
        else:
            if not stack or stack.pop() != pairs[ch]:
                return False
    return len(stack) == 0`,
  javascript: `function isValid(s) {
  const stack = [], pairs = { ')': '(', ']': '[' };
  for (const ch of s) {
    if (ch === '(' || ch === '[') stack.push(ch);
    else if (stack.pop() !== pairs[ch]) return false;
  }
  return stack.length === 0;
}`,
  typescript: `function isValid(s: string): boolean {
  const stack: string[] = [];
  const pairs: Record<string, string> = { ')': '(', ']': '[' };
  for (const ch of s) {
    if (ch === '(' || ch === '[') stack.push(ch);
    else if (stack.pop() !== pairs[ch]) return false;
  }
  return stack.length === 0;
}`,
  cpp: `bool isValid(string s) {
    stack<char> st;
    for (char ch : s) {
        if (ch == '(' || ch == '[') st.push(ch);
        else {
            if (st.empty() || (ch == ')' && st.top() != '(') || (ch == ']' && st.top() != '['))
                return false;
            st.pop();
        }
    }
    return st.empty();
}`,
  c: `bool isValid(const char* s) {
    char st[10000]; int top = 0;
    for (int i = 0; s[i]; i++) {
        if (s[i] == '(' || s[i] == '[') st[top++] = s[i];
        else if (top == 0 || (s[i] == ')' && st[--top] != '(') || (s[i] == ']' && st[--top] != '['))
            return false;
    }
    return top == 0;
}`,
  java: `public boolean isValid(String s) {
    Deque<Character> st = new ArrayDeque<>();
    for (char ch : s.toCharArray()) {
        if (ch == '(' || ch == '[') st.push(ch);
        else if (st.isEmpty() || (ch == ')' ? st.pop() != '(' : st.pop() != '[')) return false;
    }
    return st.isEmpty();
}`,
  csharp: `public bool IsValid(string s) {
    var st = new Stack<char>();
    foreach (char ch in s) {
        if (ch == '(' || ch == '[') st.Push(ch);
        else if (st.Count == 0 || (ch == ')' ? st.Pop() != '(' : st.Pop() != '[')) return false;
    }
    return st.Count == 0;
}`,
  go: `func isValid(s string) bool {
    var st []rune
    pairs := map[rune]rune{')': '(', ']': '['}
    for _, ch := range s {
        if ch == '(' || ch == '[' {
            st = append(st, ch)
        } else if len(st) == 0 || st[len(st)-1] != pairs[ch] {
            return false
        } else {
            st = st[:len(st)-1]
        }
    }
    return len(st) == 0
}`,
  rust: `pub fn is_valid(s: String) -> bool {
    let mut st = Vec::new();
    for ch in s.chars() {
        match ch {
            '(' | '[' => st.push(ch),
            ')' if st.pop() != Some('(') => return false,
            ']' if st.pop() != Some('[') => return false,
            _ => {}
        }
    }
    st.is_empty()
}`,
  swift: `func isValid(_ s: String) -> Bool {
    var st = [Character]()
    let pairs: [Character: Character] = [")": "(", "]": "["]
    for ch in s {
        if ch == "(" || ch == "[" { st.append(ch) }
        else if st.popLast() != pairs[ch] { return false }
    }
    return st.isEmpty
}`,
  kotlin: `fun isValid(s: String): Boolean {
    val st = ArrayDeque<Char>()
    val pairs = mapOf(')' to '(', ']' to '[')
    for (ch in s) {
        if (ch == '(' || ch == '[') st.addLast(ch)
        else if (st.removeLastOrNull() != pairs[ch]) return false
    }
    return st.isEmpty()
}`,
  dart: `bool isValid(String s) {
  final st = <String>[];
  const pairs = {')': '(', ']': '['};
  for (final ch in s.split('')) {
    if (ch == '(' || ch == '[') st.add(ch);
    else if (st.isEmpty || st.removeLast() != pairs[ch]) return false;
  }
  return st.isEmpty;
}`,
  php: `function isValid($s) {
    $st = []; $pairs = [')' => '(', ']' => '['];
    for ($i = 0; $i < strlen($s); $i++) {
        $ch = $s[$i];
        if ($ch === '(' || $ch === '[') $st[] = $ch;
        elseif (array_pop($st) !== $pairs[$ch]) return false;
    }
    return empty($st);
}`,
  ruby: `def valid_parentheses(s)
  st = []; pairs = { ')' => '(', ']' => '[' }
  s.each_char do |ch|
    if ch == '(' || ch == '[' then st << ch
    elsif st.pop != pairs[ch] then return false
    end
  end
  st.empty?
end`,
  scala: `def isValid(s: String): Boolean = {
  val st = scala.collection.mutable.Stack[Char]()
  val pairs = Map(')' -> '(', ']' -> '[')
  for (ch <- s) {
    if (ch == '(' || ch == '[') st.push(ch)
    else if (st.isEmpty || st.pop() != pairs(ch)) return false
  }
  st.isEmpty
}`,
  racket: `(define (valid-parens? s)
  (let loop ([cs (string->list s)] [st '()])
    (cond [(null? cs) (null? st)]
          [(or (char=? (car cs) #\\() (char=? (car cs) #\\[)) (loop (cdr cs) (cons (car cs) st))]
          [(and (pair? st) (char=? (car cs) #\\)) (char=? (car st) #\\()) (loop (cdr cs) (cdr st))]
          [(and (pair? st) (char=? (car cs) #\\]) (char=? (car st) #\\[)) (loop (cdr cs) (cdr st))]
          [else #f])))`,
  erlang: `is_valid(S) -> is_valid(S, []).
is_valid([], []) -> true;
is_valid([], _) -> false;
is_valid([$( | T], St) -> is_valid(T, [$( | St]);
is_valid([$[ | T], St) -> is_valid(T, [$[ | St]);
is_valid([$) | T], [$( | St]) -> is_valid(T, St);
is_valid([$] | T], [$[ | St]) -> is_valid(T, St);
is_valid(_, _) -> false.`,
  elixir: `def valid_parens?(s), do: do_valid(String.graphemes(s), [])
defp do_valid([], []), do: true
defp do_valid([], _), do: false
defp do_valid([c | t], st) when c in ["(", "["], do: do_valid(t, [c | st])
defp do_valid([")" | t], ["(" | st]), do: do_valid(t, st)
defp do_valid(["]" | t], ["[" | st]), do: do_valid(t, st)
defp do_valid(_, _), do: false`,
};

export const QUEUE_SNIPPETS: SnippetMap = {
  python: `from collections import deque

def process_queue(tasks):
    q = deque(tasks)
    done = []
    while q:
        curr = q.popleft()
        done.append(curr)
    return done`,
  javascript: `function processQueue(tasks) {
  const q = [...tasks], done = [];
  while (q.length > 0) {
    done.push(q.shift());
  }
  return done;
}`,
  typescript: `function processQueue<T>(tasks: T[]): T[] {
  const q: T[] = [...tasks], done: T[] = [];
  while (q.length > 0) {
    done.push(q.shift()!);
  }
  return done;
}`,
  cpp: `vector<string> processQueue(vector<string>& tasks) {
    queue<string> q;
    for (auto& t : tasks) q.push(t);
    vector<string> done;
    while (!q.empty()) { done.push_back(q.front()); q.pop(); }
    return done;
}`,
  c: `void processQueue(int* tasks, int n, int* done) {
    int q[n], front = 0, back = 0;
    for (int i = 0; i < n; i++) q[back++] = tasks[i];
    int idx = 0;
    while (front < back) done[idx++] = q[front++];
}`,
  java: `public List<String> processQueue(List<String> tasks) {
    Queue<String> q = new ArrayDeque<>(tasks);
    List<String> done = new ArrayList<>();
    while (!q.isEmpty()) done.add(q.poll());
    return done;
}`,
  csharp: `public List<string> ProcessQueue(List<string> tasks) {
    var q = new Queue<string>(tasks);
    var done = new List<string>();
    while (q.Count > 0) done.Add(q.Dequeue());
    return done;
}`,
  go: `func processQueue(tasks []string) []string {
    q := append([]string(nil), tasks...)
    var done []string
    for len(q) > 0 {
        done = append(done, q[0])
        q = q[1:]
    }
    return done
}`,
  rust: `pub fn process_queue(tasks: Vec<String>) -> Vec<String> {
    let mut q = std::collections::VecDeque::from(tasks);
    let mut done = Vec::new();
    while let Some(curr) = q.pop_front() { done.push(curr); }
    done
}`,
  swift: `func processQueue(_ tasks: [String]) -> [String] {
    var q = tasks, done = [String]()
    while !q.isEmpty { done.append(q.removeFirst()) }
    return done
}`,
  kotlin: `fun processQueue(tasks: List<String>): List<String> {
    val q = ArrayDeque(tasks)
    val done = mutableListOf<String>()
    while (q.isNotEmpty()) done.add(q.removeFirst())
    return done
}`,
  dart: `List<String> processQueue(List<String> tasks) {
  final q = List<String>.from(tasks), done = <String>[];
  while (q.isNotEmpty) done.add(q.removeAt(0));
  return done;
}`,
  php: `function processQueue($tasks) {
    $q = $tasks; $done = [];
    while ($q) $done[] = array_shift($q);
    return $done;
}`,
  ruby: `def process_queue(tasks)
  q = tasks.dup; done = []
  done << q.shift until q.empty?
  done
end`,
  scala: `def processQueue(tasks: List[String]): List[String] = {
  val q = scala.collection.mutable.Queue(tasks: _*)
  val done = scala.collection.mutable.ListBuffer[String]()
  while (q.nonEmpty) done += q.dequeue()
  done.toList
}`,
  racket: `(define (process-queue tasks)
  (let loop ([q tasks] [done '()])
    (if (null? q) (reverse done)
        (loop (cdr q) (cons (car q) done)))))`,
  erlang: `process_queue(Tasks) -> process_queue(Tasks, []).
process_queue([], Done) -> lists:reverse(Done);
process_queue([H | T], Done) -> process_queue(T, [H | Done]).`,
  elixir: `def process_queue(tasks), do: do_queue(tasks, [])
defp do_queue([], done), do: Enum.reverse(done)
defp do_queue([h | t], done), do: do_queue(t, [h | done])`,
};

export const TRIE_SNIPPETS: SnippetMap = {
  python: `class Trie:
    def insert(self, word):
        node = self.root
        for ch in word:
            if ch not in node.children:
                node.children[ch] = TrieNode()
            node = node.children[ch]
        node.is_end = True`,
  javascript: `class Trie {
  constructor() { this.root = { children: {}, isEnd: false }; }
  insert(word) {
    let node = this.root;
    for (const ch of word) {
      node.children[ch] ??= { children: {}, isEnd: false };
      node = node.children[ch];
    }
    node.isEnd = true;
  }
}`,
  typescript: `interface TrieNode { children: Record<string, TrieNode>; isEnd: boolean; }
class Trie {
  root: TrieNode = { children: {}, isEnd: false };
  insert(word: string): void {
    let node = this.root;
    for (const ch of word) {
      node.children[ch] ??= { children: {}, isEnd: false };
      node = node.children[ch]!;
    }
    node.isEnd = true;
  }
}`,
  cpp: `struct TrieNode { unordered_map<char, TrieNode*> next; bool isEnd = false; };
void insert(TrieNode* root, const string& word) {
    TrieNode* node = root;
    for (char ch : word) {
        if (!node->next[ch]) node->next[ch] = new TrieNode();
        node = node->next[ch];
    }
    node->isEnd = true;
}`,
  c: `typedef struct TrieNode { struct TrieNode* next[26]; bool isEnd; } TrieNode;
void insert(TrieNode* root, const char* word) {
    TrieNode* node = root;
    for (int i = 0; word[i]; i++) {
        int idx = word[i] - 'a';
        if (!node->next[idx]) node->next[idx] = calloc(1, sizeof(TrieNode));
        node = node->next[idx];
    }
    node->isEnd = true;
}`,
  java: `class TrieNode { Map<Character, TrieNode> next = new HashMap<>(); boolean isEnd; }
public void insert(TrieNode root, String word) {
    TrieNode node = root;
    for (char ch : word.toCharArray()) {
        node = node.next.computeIfAbsent(ch, k -> new TrieNode());
    }
    node.isEnd = true;
}`,
  csharp: `class TrieNode { public Dictionary<char, TrieNode> Next = new(); public bool IsEnd; }
public void Insert(TrieNode root, string word) {
    var node = root;
    foreach (char ch in word) {
        if (!node.Next.ContainsKey(ch)) node.Next[ch] = new TrieNode();
        node = node.Next[ch];
    }
    node.IsEnd = true;
}`,
  go: `type TrieNode struct { next map[rune]*TrieNode; isEnd bool }
func (t *TrieNode) Insert(word string) {
    node := t
    for _, ch := range word {
        if node.next[ch] == nil { node.next[ch] = &TrieNode{next: map[rune]*TrieNode{}} }
        node = node.next[ch]
    }
    node.isEnd = true
}`,
  rust: `#[derive(Default)]
struct TrieNode { next: std::collections::HashMap<char, TrieNode>, is_end: bool }
impl TrieNode {
    fn insert(&mut self, word: &str) {
        let mut node = self;
        for ch in word.chars() { node = node.next.entry(ch).or_default(); }
        node.is_end = true;
    }
}`,
  swift: `class TrieNode { var next = [Character: TrieNode](); var isEnd = false }
func insert(_ root: TrieNode, _ word: String) {
    var node = root
    for ch in word {
        if node.next[ch] == nil { node.next[ch] = TrieNode() }
        node = node.next[ch]!
    }
    node.isEnd = true
}`,
  kotlin: `class TrieNode { val next = HashMap<Char, TrieNode>(); var isEnd = false }
fun insert(root: TrieNode, word: String) {
    var node = root
    for (ch in word) node = node.next.getOrPut(ch) { TrieNode() }
    node.isEnd = true
}`,
  dart: `class TrieNode { final next = <String, TrieNode>{}; bool isEnd = false; }
void insert(TrieNode root, String word) {
  var node = root;
  for (final ch in word.split('')) {
    node = node.next.putIfAbsent(ch, () => TrieNode());
  }
  node.isEnd = true;
}`,
  php: `function trieInsert(&$root, $word) {
    $node = &$root;
    for ($i = 0; $i < strlen($word); $i++) {
        $ch = $word[$i];
        if (!isset($node['next'][$ch])) $node['next'][$ch] = ['next' => [], 'end' => false];
        $node = &$node['next'][$ch];
    }
    $node['end'] = true;
}`,
  ruby: `def trie_insert(root, word)
  node = root
  word.each_char { |ch| node = (node[ch] ||= {}) }
  node[:end] = true
end`,
  scala: `class TrieNode { val next = scala.collection.mutable.Map[Char, TrieNode](); var isEnd = false }
def insert(root: TrieNode, word: String): Unit = {
  var node = root
  for (ch <- word) node = node.next.getOrElseUpdate(ch, new TrieNode())
  node.isEnd = true
}`,
  racket: `(define (trie-insert trie chars)
  (match chars
    ['() (hash-set trie 'end #t)]
    [(cons c rest) (hash-set trie c (trie-insert (hash-ref trie c (hash)) rest))]))`,
  erlang: `trie_insert(Trie, []) -> Trie#{end => true};
trie_insert(Trie, [C | Rest]) ->
    Child = trie_insert(maps:get(C, Trie, #{}), Rest),
    Trie#{C => Child}.`,
  elixir: `def trie_insert(trie, []), do: Map.put(trie, :end, true)
def trie_insert(trie, [c | rest]) do
  Map.put(trie, c, trie_insert(Map.get(trie, c, %{}), rest))
end`,
};
