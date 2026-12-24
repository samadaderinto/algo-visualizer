import type { SnippetMap } from './arrayAndSearch';

export const BFS_SNIPPETS: SnippetMap = {
  python: `from collections import deque

def bfs_traverse(graph, start):
    visited = set([start])
    q = deque([start])
    order = []
    while q:
        node = q.popleft()
        order.append(node)
        for nxt in graph.get(node, []):
            if nxt not in visited:
                visited.add(nxt)
                q.append(nxt)
    return order`,
  javascript: `function bfsTraverse(graph, start) {
  const visited = new Set([start]);
  const q = [start];
  const order = [];
  while (q.length > 0) {
    const node = q.shift();
    order.push(node);
    for (const nxt of graph[node] ?? []) {
      if (!visited.has(nxt)) { visited.add(nxt); q.push(nxt); }
    }
  }
  return order;
}`,
  typescript: `function bfsTraverse(graph: Record<number, number[]>, start: number): number[] {
  const visited = new Set<number>([start]);
  const q: number[] = [start];
  const order: number[] = [];
  while (q.length > 0) {
    const node = q.shift()!;
    order.push(node);
    for (const nxt of graph[node] ?? []) {
      if (!visited.has(nxt)) { visited.add(nxt); q.push(nxt); }
    }
  }
  return order;
}`,
  cpp: `vector<int> bfsTraverse(vector<vector<int>>& graph, int start) {
    vector<bool> vis(graph.size(), false);
    queue<int> q; vector<int> order;
    vis[start] = true; q.push(start);
    while (!q.empty()) {
        int u = q.front(); q.pop();
        order.push_back(u);
        for (int v : graph[u])
            if (!vis[v]) { vis[v] = true; q.push(v); }
    }
    return order;
}`,
  c: `void bfsTraverse(int n, int adj[n][n], int start, int* order, int* len) {
    int vis[n], q[n], front = 0, back = 0;
    for (int i = 0; i < n; i++) vis[i] = 0;
    vis[start] = 1; q[back++] = start; *len = 0;
    while (front < back) {
        int u = q[front++]; order[(*len)++] = u;
        for (int v = 0; v < n; v++)
            if (adj[u][v] && !vis[v]) { vis[v] = 1; q[back++] = v; }
    }
}`,
  java: `public List<Integer> bfsTraverse(Map<Integer, List<Integer>> graph, int start) {
    Set<Integer> vis = new HashSet<>(List.of(start));
    Queue<Integer> q = new ArrayDeque<>(List.of(start));
    List<Integer> order = new ArrayList<>();
    while (!q.isEmpty()) {
        int u = q.poll();
        order.add(u);
        for (int v : graph.getOrDefault(u, List.of()))
            if (vis.add(v)) q.offer(v);
    }
    return order;
}`,
  csharp: `public List<int> BfsTraverse(Dictionary<int, List<int>> graph, int start) {
    var vis = new HashSet<int> { start };
    var q = new Queue<int>(); q.Enqueue(start);
    var order = new List<int>();
    while (q.Count > 0) {
        int u = q.Dequeue(); order.Add(u);
        foreach (int v in graph.GetValueOrDefault(u, new()))
            if (vis.Add(v)) q.Enqueue(v);
    }
    return order;
}`,
  go: `func bfsTraverse(graph map[int][]int, start int) []int {
    vis := map[int]bool{start: true}
    q := []int{start}
    var order []int
    for len(q) > 0 {
        u := q[0]; q = q[1:]
        order = append(order, u)
        for _, v := range graph[u] {
            if !vis[v] { vis[v] = true; q = append(q, v) }
        }
    }
    return order
}`,
  rust: `pub fn bfs_traverse(graph: &[Vec<usize>], start: usize) -> Vec<usize> {
    let mut vis = vec![false; graph.len()];
    let mut q = std::collections::VecDeque::from([start]);
    let mut order = Vec::new();
    vis[start] = true;
    while let Some(u) = q.pop_front() {
        order.push(u);
        for &v in &graph[u] {
            if !vis[v] { vis[v] = true; q.push_back(v); }
        }
    }
    order
}`,
  swift: `func bfsTraverse(_ graph: [Int: [Int]], _ start: Int) -> [Int] {
    var vis: Set<Int> = [start]
    var q = [start], order = [Int]()
    while !q.isEmpty {
        let u = q.removeFirst()
        order.append(u)
        for v in graph[u, default: []] where vis.insert(v).inserted { q.append(v) }
    }
    return order
}`,
  kotlin: `fun bfsTraverse(graph: Map<Int, List<Int>>, start: Int): List<Int> {
    val vis = HashSet<Int>().apply { add(start) }
    val q = ArrayDeque<Int>().apply { add(start) }
    val order = mutableListOf<Int>()
    while (q.isNotEmpty()) {
        val u = q.removeFirst(); order.add(u)
        for (v in graph[u].orEmpty()) if (vis.add(v)) q.addLast(v)
    }
    return order
}`,
  dart: `List<int> bfsTraverse(Map<int, List<int>> graph, int start) {
  final vis = <int>{start};
  final q = <int>[start], order = <int>[];
  while (q.isNotEmpty) {
    final u = q.removeAt(0);
    order.add(u);
    for (final v in graph[u] ?? []) {
      if (vis.add(v)) q.add(v);
    }
  }
  return order;
}`,
  php: `function bfsTraverse($graph, $start) {
    $vis = [$start => true]; $q = [$start]; $order = [];
    while ($q) {
        $u = array_shift($q); $order[] = $u;
        foreach ($graph[$u] ?? [] as $v) {
            if (!isset($vis[$v])) { $vis[$v] = true; $q[] = $v; }
        }
    }
    return $order;
}`,
  ruby: `def bfs_traverse(graph, start)
  vis = { start => true }; q = [start]; order = []
  until q.empty?
    u = q.shift; order << u
    graph.fetch(u, []).each { |v| (vis[v] = true; q << v) unless vis[v] }
  end
  order
end`,
  scala: `def bfsTraverse(graph: Map[Int, List[Int]], start: Int): List[Int] = {
  val vis = scala.collection.mutable.Set(start)
  val q = scala.collection.mutable.Queue(start)
  val order = scala.collection.mutable.ListBuffer[Int]()
  while (q.nonEmpty) {
    val u = q.dequeue(); order += u
    for (v <- graph.getOrElse(u, Nil) if vis.add(v)) q.enqueue(v)
  }
  order.toList
}`,
  racket: `(define (bfs graph start)
  (let loop ([q (list start)] [vis (set start)] [order '()])
    (if (null? q) (reverse order)
        (let* ([u (car q)]
               [nbs (filter (λ (v) (not (set-member? vis v))) (hash-ref graph u '()))])
          (loop (append (cdr q) nbs) (for/fold ([s vis]) ([v nbs]) (set-add s v)) (cons u order))))))`,
  erlang: `bfs(Graph, Start) -> bfs([Start], #{Start => true}, Graph, []).
bfs([], _, _, Order) -> lists:reverse(Order);
bfs([U | Q], Vis, Graph, Order) ->
    Nbs = [V || V <- maps:get(U, Graph, []), not maps:is_key(V, Vis)],
    Vis2 = lists:foldl(fun(V, Acc) -> Acc#{V => true} end, Vis, Nbs),
    bfs(Q ++ Nbs, Vis2, Graph, [U | Order]).`,
  elixir: `def bfs(graph, start), do: do_bfs([start], MapSet.new([start]), graph, [])
defp do_bfs([], _, _, order), do: Enum.reverse(order)
defp do_bfs([u | q], vis, graph, order) do
  nbs = Enum.reject(Map.get(graph, u, []), &MapSet.member?(vis, &1))
  vis2 = Enum.reduce(nbs, vis, &MapSet.put(&2, &1))
  do_bfs(q ++ nbs, vis2, graph, [u | order])
end`,
};

export const DFS_SNIPPETS: SnippetMap = {
  python: `def dfs_traverse(graph, start):
    visited = set()
    order = []
    def dfs(u):
        visited.add(u)
        order.append(u)
        for v in graph.get(u, []):
            if v not in visited:
                dfs(v)
    dfs(start)
    return order`,
  javascript: `function dfsTraverse(graph, start) {
  const visited = new Set(), order = [];
  function dfs(u) {
    visited.add(u);
    order.push(u);
    for (const v of graph[u] ?? []) {
      if (!visited.has(v)) dfs(v);
    }
  }
  dfs(start);
  return order;
}`,
  typescript: `function dfsTraverse(graph: Record<number, number[]>, start: number): number[] {
  const visited = new Set<number>(), order: number[] = [];
  function dfs(u: number): void {
    visited.add(u);
    order.push(u);
    for (const v of graph[u] ?? []) {
      if (!visited.has(v)) dfs(v);
    }
  }
  dfs(start);
  return order;
}`,
  cpp: `void dfs(vector<vector<int>>& g, int u, vector<bool>& vis, vector<int>& order) {
    vis[u] = true;
    order.push_back(u);
    for (int v : g[u]) if (!vis[v]) dfs(g, v, vis, order);
}`,
  c: `void dfs(int n, int adj[n][n], int u, int* vis, int* order, int* len) {
    vis[u] = 1;
    order[(*len)++] = u;
    for (int v = 0; v < n; v++)
        if (adj[u][v] && !vis[v]) dfs(n, adj, v, vis, order, len);
}`,
  java: `void dfs(Map<Integer, List<Integer>> g, int u, Set<Integer> vis, List<Integer> order) {
    vis.add(u);
    order.add(u);
    for (int v : g.getOrDefault(u, List.of()))
        if (!vis.contains(v)) dfs(g, v, vis, order);
}`,
  csharp: `void Dfs(Dictionary<int, List<int>> g, int u, HashSet<int> vis, List<int> order) {
    vis.Add(u); order.Add(u);
    foreach (int v in g.GetValueOrDefault(u, new()))
        if (!vis.Contains(v)) Dfs(g, v, vis, order);
}`,
  go: `func dfs(g map[int][]int, u int, vis map[int]bool, order *[]int) {
    vis[u] = true
    *order = append(*order, u)
    for _, v := range g[u] {
        if !vis[v] { dfs(g, v, vis, order) }
    }
}`,
  rust: `fn dfs(g: &[Vec<usize>], u: usize, vis: &mut [bool], order: &mut Vec<usize>) {
    vis[u] = true;
    order.push(u);
    for &v in &g[u] {
        if !vis[v] { dfs(g, v, vis, order); }
    }
}`,
  swift: `func dfs(_ g: [Int: [Int]], _ u: Int, _ vis: inout Set<Int>, _ order: inout [Int]) {
    vis.insert(u); order.append(u)
    for v in g[u, default: []] where !vis.contains(v) {
        dfs(g, v, &vis, &order)
    }
}`,
  kotlin: `fun dfs(g: Map<Int, List<Int>>, u: Int, vis: MutableSet<Int>, order: MutableList<Int>) {
    vis.add(u); order.add(u)
    for (v in g[u].orEmpty()) if (v !in vis) dfs(g, v, vis, order)
}`,
  dart: `void dfs(Map<int, List<int>> g, int u, Set<int> vis, List<int> order) {
  vis.add(u); order.add(u);
  for (final v in g[u] ?? []) {
    if (!vis.contains(v)) dfs(g, v, vis, order);
  }
}`,
  php: `function dfs($g, $u, &$vis, &$order) {
    $vis[$u] = true; $order[] = $u;
    foreach ($g[$u] ?? [] as $v) {
        if (!isset($vis[$v])) dfs($g, $v, $vis, $order);
    }
}`,
  ruby: `def dfs(g, u, vis = {}, order = [])
  vis[u] = true; order << u
  g.fetch(u, []).each { |v| dfs(g, v, vis, order) unless vis[v] }
  order
end`,
  scala: `def dfs(g: Map[Int, List[Int]], u: Int, vis: scala.collection.mutable.Set[Int], order: scala.collection.mutable.ListBuffer[Int]): Unit = {
  vis += u; order += u
  for (v <- g.getOrElse(u, Nil) if !vis(v)) dfs(g, v, vis, order)
}`,
  racket: `(define (dfs graph u vis order)
  (if (set-member? vis u) (values vis order)
      (for/fold ([v (set-add vis u)] [o (cons u order)]) ([nxt (hash-ref graph u '())])
        (dfs graph nxt v o))))`,
  erlang: `dfs(Graph, Start) ->
    {_, Order} = dfs(Graph, Start, #{}, []),
    lists:reverse(Order).
dfs(G, U, Vis, Order) ->
    case maps:is_key(U, Vis) of
        true -> {Vis, Order};
        false -> lists:foldl(fun(V, {Vs, Or}) -> dfs(G, V, Vs, Or) end, {Vis#{U => true}, [U | Order]}, maps:get(U, G, []))
    end.`,
  elixir: `def dfs(graph, start), do: do_dfs(graph, start, MapSet.new(), []) |> elem(1) |> Enum.reverse()
defp do_dfs(g, u, vis, order) do
  if MapSet.member?(vis, u), do: {vis, order},
  else: Enum.reduce(Map.get(g, u, []), {MapSet.put(vis, u), [u | order]}, fn v, {vs, ord} -> do_dfs(g, v, vs, ord) end)
end`,
};

export const DIJKSTRA_SNIPPETS: SnippetMap = {
  python: `def dijkstra(graph, start):
    dist = {u: inf for u in graph}
    dist[start] = 0
    pq = [(0, start)]
    while pq:
        d, u = heappop(pq)
        for v, w in graph[u]:
            if d + w < dist[v]:
                dist[v] = d + w
                heappush(pq, (dist[v], v))`,
  javascript: `function dijkstra(graph, start) {
  const dist = { [start]: 0 };
  const pq = [[0, start]];
  while (pq.length > 0) {
    pq.sort((a, b) => a[0] - b[0]);
    const [d, u] = pq.shift();
    if (d > (dist[u] ?? Infinity)) continue;
    for (const [v, w] of graph[u] ?? []) {
      if (d + w < (dist[v] ?? Infinity)) {
        dist[v] = d + w; pq.push([dist[v], v]);
      }
    }
  }
  return dist;
}`,
  typescript: `function dijkstra(graph: Record<string, [string, number][]>, start: string): Record<string, number> {
  const dist: Record<string, number> = { [start]: 0 };
  const pq: [number, string][] = [[0, start]];
  while (pq.length > 0) {
    pq.sort((a, b) => a[0] - b[0]);
    const [d, u] = pq.shift()!;
    if (d > (dist[u] ?? Infinity)) continue;
    for (const [v, w] of graph[u] ?? []) {
      if (d + w < (dist[v] ?? Infinity)) {
        dist[v] = d + w; pq.push([dist[v]!, v]);
      }
    }
  }
  return dist;
}`,
  cpp: `vector<int> dijkstra(int n, vector<vector<pair<int,int>>>& g, int start) {
    vector<int> dist(n, INT_MAX);
    priority_queue<pair<int,int>, vector<pair<int,int>>, greater<>> pq;
    dist[start] = 0; pq.push({0, start});
    while (!pq.empty()) {
        auto [d, u] = pq.top(); pq.pop();
        if (d > dist[u]) continue;
        for (auto [v, w] : g[u])
            if (d + w < dist[v]) { dist[v] = d + w; pq.push({dist[v], v}); }
    }
    return dist;
}`,
  c: `void dijkstra(int n, int w[n][n], int start, int* dist) {
    int vis[n];
    for (int i = 0; i < n; i++) { dist[i] = 1e9; vis[i] = 0; }
    dist[start] = 0;
    for (int k = 0; k < n; k++) {
        int u = -1;
        for (int i = 0; i < n; i++) if (!vis[i] && (u == -1 || dist[i] < dist[u])) u = i;
        vis[u] = 1;
        for (int v = 0; v < n; v++)
            if (w[u][v] && dist[u] + w[u][v] < dist[v]) dist[v] = dist[u] + w[u][v];
    }
}`,
  java: `public int[] dijkstra(int n, List<List<int[]>> g, int start) {
    int[] dist = new int[n]; Arrays.fill(dist, Integer.MAX_VALUE);
    dist[start] = 0;
    PriorityQueue<int[]> pq = new PriorityQueue<>(Comparator.comparingInt(a -> a[0]));
    pq.offer(new int[]{0, start});
    while (!pq.isEmpty()) {
        int[] cur = pq.poll();
        if (cur[0] > dist[cur[1]]) continue;
        for (int[] e : g.get(cur[1]))
            if (cur[0] + e[1] < dist[e[0]]) { dist[e[0]] = cur[0] + e[1]; pq.offer(new int[]{dist[e[0]], e[0]}); }
    }
    return dist;
}`,
  csharp: `public int[] Dijkstra(int n, List<(int v, int w)>[] g, int start) {
    var dist = Enumerable.Repeat(int.MaxValue, n).ToArray(); dist[start] = 0;
    var pq = new PriorityQueue<int, int>(); pq.Enqueue(start, 0);
    while (pq.TryDequeue(out int u, out int d)) {
        if (d > dist[u]) continue;
        foreach (var (v, w) in g[u])
            if (d + w < dist[v]) { dist[v] = d + w; pq.Enqueue(v, dist[v]); }
    }
    return dist;
}`,
  go: `func dijkstra(n int, g [][][2]int, start int) []int {
    dist := make([]int, n)
    for i := range dist { dist[i] = 1 << 30 }
    dist[start] = 0
    vis := make([]bool, n)
    for range n {
        u := -1
        for i := range n { if !vis[i] && (u == -1 || dist[i] < dist[u]) { u = i } }
        vis[u] = true
        for _, e := range g[u] {
            if dist[u]+e[1] < dist[e[0]] { dist[e[0]] = dist[u] + e[1] }
        }
    }
    return dist
}`,
  rust: `pub fn dijkstra(g: &[Vec<(usize, i32)>], start: usize) -> Vec<i32> {
    let mut dist = vec![i32::MAX; g.len()];
    let mut pq = std::collections::BinaryHeap::new();
    dist[start] = 0; pq.push(std::cmp::Reverse((0, start)));
    while let Some(std::cmp::Reverse((d, u))) = pq.pop() {
        if d > dist[u] { continue; }
        for &(v, w) in &g[u] {
            if d + w < dist[v] { dist[v] = d + w; pq.push(std::cmp::Reverse((dist[v], v))); }
        }
    }
    dist
}`,
  swift: `func dijkstra(_ n: Int, _ g: [[(Int, Int)]], _ start: Int) -> [Int] {
    var dist = Array(repeating: Int.max, count: n), vis = Array(repeating: false, count: n)
    dist[start] = 0
    for _ in 0..<n {
        let u = (0..<n).filter { !vis[$0] }.min { dist[$0] < dist[$1] }!
        vis[u] = true
        for (v, w) in g[u] where dist[u] != Int.max && dist[u] + w < dist[v] {
            dist[v] = dist[u] + w
        }
    }
    return dist
}`,
  kotlin: `fun dijkstra(n: Int, g: Array<List<Pair<Int, Int>>>, start: Int): IntArray {
    val dist = IntArray(n) { Int.MAX_VALUE }; dist[start] = 0
    val pq = java.util.PriorityQueue<Pair<Int, Int>>(compareBy { it.first })
    pq.add(0 to start)
    while (pq.isNotEmpty()) {
        val (d, u) = pq.poll()
        if (d > dist[u]) continue
        for ((v, w) in g[u]) if (d + w < dist[v]) { dist[v] = d + w; pq.add(dist[v] to v) }
    }
    return dist
}`,
  dart: `List<int> dijkstra(int n, List<List<List<int>>> g, int start) {
  final dist = List.filled(n, 1 << 30), vis = List.filled(n, false);
  dist[start] = 0;
  for (var k = 0; k < n; k++) {
    var u = -1;
    for (var i = 0; i < n; i++) if (!vis[i] && (u == -1 || dist[i] < dist[u])) u = i;
    vis[u] = true;
    for (final e in g[u]) if (dist[u] + e[1] < dist[e[0]]) dist[e[0]] = dist[u] + e[1];
  }
  return dist;
}`,
  php: `function dijkstra($g, $start) {
    $dist = [$start => 0]; $pq = new SplPriorityQueue();
    $pq->setExtractFlags(SplPriorityQueue::EXTR_BOTH);
    $pq->insert($start, 0);
    while (!$pq->isEmpty()) {
        $cur = $pq->extract(); $u = $cur['data']; $d = -$cur['priority'];
        if ($d > ($dist[$u] ?? INF)) continue;
        foreach ($g[$u] ?? [] as [$v, $w])
            if ($d + $w < ($dist[$v] ?? INF)) { $dist[$v] = $d + $w; $pq->insert($v, -$dist[$v]); }
    }
    return $dist;
}`,
  ruby: `def dijkstra(g, start)
  dist = Hash.new(Float::INFINITY); dist[start] = 0
  pq = [[0, start]]
  until pq.empty?
    pq.sort_by!(&:first); d, u = pq.shift
    next if d > dist[u]
    g.fetch(u, []).each { |v, w| (dist[v] = d + w; pq << [dist[v], v]) if d + w < dist[v] }
  end
  dist
end`,
  scala: `def dijkstra(n: Int, g: Array[List[(Int, Int)]], start: Int): Array[Int] = {
  val dist = Array.fill(n)(Int.MaxValue); dist(start) = 0
  val pq = scala.collection.mutable.PriorityQueue[(Int, Int)]()(Ordering.by(-_._1))
  pq.enqueue((0, start))
  while (pq.nonEmpty) {
    val (d, u) = pq.dequeue()
    if (d <= dist(u)) for ((v, w) <- g(u) if d + w < dist(v)) { dist(v) = d + w; pq.enqueue((dist(v), v)) }
  }
  dist
}`,
  racket: `(define (dijkstra graph start)
  (let loop ([pq (list (cons 0 start))] [dist (hash start 0)])
    (if (null? pq) dist
        (let* ([sorted (sort pq < #:key car)] [d (caar sorted)] [u (cdar sorted)])
          (if (> d (hash-ref dist u +inf.0)) (loop (cdr sorted) dist)
              (let-values ([(pq2 d2)
                (for/fold ([q (cdr sorted)] [ds dist]) ([e (hash-ref graph u '())])
                  (let ([nd (+ d (cdr e))])
                    (if (< nd (hash-ref ds (car e) +inf.0))
                        (values (cons (cons nd (car e)) q) (hash-set ds (car e) nd))
                        (values q ds))))])
                (loop pq2 d2)))))))`,
  erlang: `dijkstra(Graph, Start) -> dijkstra([{0, Start}], #{Start => 0}, Graph).
dijkstra([], Dist, _) -> Dist;
dijkstra(PQ, Dist, Graph) ->
    [{D, U} | Rest] = lists:sort(PQ),
    case D > maps:get(U, Dist, infinity) of
        true -> dijkstra(Rest, Dist, Graph);
        false ->
            {PQ2, Dist2} = lists:foldl(fun({V, W}, {Q, Ds}) ->
                ND = D + W,
                case ND < maps:get(V, Ds, infinity) of
                    true -> {[{ND, V} | Q], Ds#{V => ND}};
                    false -> {Q, Ds}
                end
            end, {Rest, Dist}, maps:get(U, Graph, [])),
            dijkstra(PQ2, Dist2, Graph)
    end.`,
  elixir: `def dijkstra(graph, start), do: do_dijk([{0, start}], %{start => 0}, graph)
defp do_dijk([], dist, _), do: dist
defp do_dijk(pq, dist, graph) do
  [{d, u} | rest] = Enum.sort(pq)
  if d > Map.get(dist, u, :infinity), do: do_dijk(rest, dist, graph),
  else:
    {pq2, dist2} = Enum.reduce(Map.get(graph, u, []), {rest, dist}, fn {v, w}, {q, ds} ->
      if d + w < Map.get(ds, v, :infinity), do: {[{d + w, v} | q], Map.put(ds, v, d + w)}, else: {q, ds}
    end)
    do_dijk(pq2, dist2, graph)
end`,
};

export const HEAP_SNIPPETS: SnippetMap = {
  python: `import heapq

def min_heap_ops(nums):
    h = []
    for x in nums:
        heapq.heappush(h, x)
    heapq.heappop(h)
    return h`,
  javascript: `class MinHeap {
  constructor() { this.h = []; }
  push(val) {
    this.h.push(val);
    let i = this.h.length - 1;
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (this.h[p] <= this.h[i]) break;
      [this.h[p], this.h[i]] = [this.h[i], this.h[p]];
      i = p;
    }
  }
}`,
  typescript: `class MinHeap {
  private h: number[] = [];
  push(val: number): void {
    this.h.push(val);
    let i = this.h.length - 1;
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (this.h[p]! <= this.h[i]!) break;
      [this.h[p], this.h[i]] = [this.h[i]!, this.h[p]!];
      i = p;
    }
  }
}`,
  cpp: `vector<int> minHeapOps(vector<int>& nums) {
    priority_queue<int, vector<int>, greater<int>> pq;
    for (int x : nums) pq.push(x);
    if (!pq.empty()) pq.pop();
    vector<int> res;
    while (!pq.empty()) { res.push_back(pq.top()); pq.pop(); }
    return res;
}`,
  c: `void heapPush(int* h, int* sz, int val) {
    int i = (*sz)++; h[i] = val;
    while (i > 0) {
        int p = (i - 1) / 2;
        if (h[p] <= h[i]) break;
        int t = h[p]; h[p] = h[i]; h[i] = t; i = p;
    }
}`,
  java: `public List<Integer> minHeapOps(int[] nums) {
    PriorityQueue<Integer> pq = new PriorityQueue<>();
    for (int x : nums) pq.offer(x);
    if (!pq.isEmpty()) pq.poll();
    return new ArrayList<>(pq);
}`,
  csharp: `public List<int> MinHeapOps(int[] nums) {
    var pq = new PriorityQueue<int, int>();
    foreach (int x in nums) pq.Enqueue(x, x);
    if (pq.Count > 0) pq.Dequeue();
    var res = new List<int>();
    while (pq.TryDequeue(out int v, out _)) res.Add(v);
    return res;
}`,
  go: `type MinHeap []int
func (h MinHeap) Len() int           { return len(h) }
func (h MinHeap) Less(i, j int) bool { return h[i] < h[j] }
func (h MinHeap) Swap(i, j int)      { h[i], h[j] = h[j], h[i] }
func (h *MinHeap) Push(x any)        { *h = append(*h, x.(int)) }
func (h *MinHeap) Pop() any          { old := *h; x := old[len(old)-1]; *h = old[:len(old)-1]; return x }`,
  rust: `pub fn min_heap_ops(nums: Vec<i32>) -> Vec<i32> {
    use std::{cmp::Reverse, collections::BinaryHeap};
    let mut pq: BinaryHeap<Reverse<i32>> = nums.into_iter().map(Reverse).collect();
    pq.pop();
    pq.into_sorted_vec().into_iter().map(|Reverse(x)| x).collect()
}`,
  swift: `func heapPush(_ h: inout [Int], _ val: Int) {
    h.append(val)
    var i = h.count - 1
    while i > 0 {
        let p = (i - 1) / 2
        if h[p] <= h[i] { break }
        h.swapAt(p, i); i = p
    }
}`,
  kotlin: `fun minHeapOps(nums: IntArray): List<Int> {
    val pq = java.util.PriorityQueue<Int>()
    nums.forEach { pq.offer(it) }
    pq.poll()
    return pq.toList()
}`,
  dart: `void heapPush(List<int> h, int val) {
  h.add(val);
  var i = h.length - 1;
  while (i > 0) {
    final p = (i - 1) >> 1;
    if (h[p] <= h[i]) break;
    final t = h[p]; h[p] = h[i]; h[i] = t; i = p;
  }
}`,
  php: `function minHeapOps($nums) {
    $pq = new SplMinHeap();
    foreach ($nums as $x) $pq->insert($x);
    if (!$pq->isEmpty()) $pq->extract();
    return iterator_to_array($pq);
}`,
  ruby: `def heap_push(h, val)
  h << val
  i = h.length - 1
  while i > 0
    p = (i - 1) / 2
    break if h[p] <= h[i]
    h[p], h[i] = h[i], h[p]; i = p
  end
end`,
  scala: `def minHeapOps(nums: Array[Int]): Array[Int] = {
  val pq = scala.collection.mutable.PriorityQueue[Int]()(Ordering.Int.reverse)
  nums.foreach(pq.enqueue(_))
  if (pq.nonEmpty) pq.dequeue()
  pq.toArray
}`,
  racket: `(define (min-heap-ops nums)
  (define h (make-heap <=))
  (for ([x nums]) (heap-add! h x))
  (heap-remove-min! h)
  (heap->vector h))`,
  erlang: `min_heap_ops(Nums) ->
    [_ | Rest] = lists:sort(Nums),
    Rest.`,
  elixir: `def min_heap_ops(nums) do
  [_ | rest] = Enum.sort(nums)
  rest
end`,
};
