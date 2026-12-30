# Algo Visualizer

Step through an algorithm and see what each line changes. Explore **20 built-in examples** or run your own solution locally. No account or internet connection is required for playback.

[Download v0.2.0](https://github.com/samadaderinto/algo-visualizer/releases/tag/v0.2.0) · [Explore the presets](#explore-the-presets) · [Run your own code](#run-your-own-code) · [Build from source](#build-from-source)

![Two Sum in dark mode with Store 2 → 0 selected, the Python assignment highlighted and a new entry in the seen map](docs/screenshots/two-sum.png)

## Download

| Platform | Direct download | Installation |
| --- | --- | --- |
| macOS · Apple silicon | [Mac ZIP](https://github.com/samadaderinto/algo-visualizer/releases/download/v0.2.0/Algo-Visualizer-0.2.0-mac-arm64.zip) | Unzip, then drag **Algo Visualizer** into Applications. |
| Windows · x64 | [Windows installer](https://github.com/samadaderinto/algo-visualizer/releases/download/v0.2.0/Algo-Visualizer-Setup-0.2.0-x64.exe) | Run Setup, then open **Algo Visualizer** from Start. |
| Debian / Ubuntu · x64 | [Linux package](https://github.com/samadaderinto/algo-visualizer/releases/download/v0.2.0/algo-visualizer_0.2.0_amd64.deb) | In your download folder, run `sudo apt install ./algo-visualizer_0.2.0_amd64.deb`. Look under Development in Applications. |

The Mac build is ad hoc signed and hasn't been notarized. Windows and Linux packages are unsigned and were checked at the package level only. Your OS may display a warning. You can compare your download with the [SHA-256 checksums](https://github.com/samadaderinto/algo-visualizer/releases/download/v0.2.0/SHA256SUMS.txt).

## Explore the presets

### Geometry · Which points make the cut?

Open **K Closest Points to Origin** and select **Set cutoff to 2.00** on the timeline. The dashed circle shows the previous cutoff. The filled points are the three that remain. Try **Convex Hull** to see which turns remove a point from the boundary. Both examples use Python.

![K Closest Points with the active code line, distance cutoff and operation timeline](docs/screenshots/geometry.png)

For your own code, choose **Computational Geometry** and pass a list of coordinate pairs such as `points = [[-2, 1], [3, 4], [0, -1]]`. Use the **2D Plot** selectors to change the variable or draw lines, distances, circles or polygons. Drag to pan and scroll to zoom.

### Two Sum · What does the map remember?

Open **Home Presets → Two Sum (Hash Map)**. The target is 9. Select **Store 2 → 0** on the timeline to see the empty map gain its first entry. Then select **Find match for 7**. The complement is 2, and the map already has its index. The function returns indices 0 and 2.

Use the step arrows to move one trace step at a time, drag the scrubber to revisit a step, or press Play and adjust the speed slider.

### Breadth-first search · Which node comes next?

Select **Breadth-First Search → Discover and enqueue 3, 4**. The queue changes from `[1, 2]` to `[2, 3, 4]`. Node 2 was already waiting, so it comes before the newly discovered nodes. Follow the highlighted node in the graph as you step forward.

![BFS in light mode showing the queue before and after discovery, with node 2 active in the graph](docs/screenshots/bfs.png)

<details>
<summary>Browse all 20 examples</summary>

| Topic | Examples |
| --- | --- |
| Arrays and hashing | Two Sum, Sliding Window, Jump Game |
| Sorting and search | Bubble Sort, Quick Sort partition, Binary Search |
| Computational geometry | K Closest Points to Origin, Convex Hull |
| Graphs | BFS, DFS, Dijkstra |
| Data structures | Stack, Queue, Trie, Binary Search Tree, Linked List reversal, Min-Heap |
| Strings, dynamic programming and bits | KMP, Longest Increasing Subsequence, Bitmask subsets |

</details>

## Run your own code

**Only run code you trust.** Custom solutions execute on your computer. Install the relevant runtime or compiler and make it available on your PATH. The built-in presets work without additional language tools.

1. Open **Create / Dry-Run**, choose **Python 3** and paste this function.

   ```python
   def sum_values(values):
       total = 0
       for value in values:
           total += value
       return total
   ```

2. Enter `values = [2, 5, 1, 4]` in the first test case and click **Dry Run**.
3. Click the gutter beside line 4 to set a breakpoint. Play through the loop and watch `total` and `value`. On the final iteration, the next addition takes the total from 8 to 12.
4. Save the visualization locally to revisit it, or export the trace as Markdown or JSON.

![Python dry run paused at total += value with total equal to 8 and value equal to 4](docs/screenshots/dry-run.png)

## Build from source

With Node.js and npm installed, run the following from the repository root.

```sh
npm ci
npm run build
npm test
```

Use `npm run dev` for development. The build includes TypeScript checks. The tests cover unit, integration and Electron end-to-end workflows.

| Build host | Command | Output in `release/` |
| --- | --- | --- |
| macOS | `npm run pack:mac` | Application bundle |
| Windows | `npm run pack:win` | x64 NSIS installer |
| Linux | `npm run pack:linux` | x64 Debian package |
