# Algo Visualizer

100% local, minimalist macOS desktop application for visualizing LeetCode algorithms and dry-running pasted solutions step-by-step.

## Features

- **Home Presets**: Built-in step-by-step visualizations for BFS, DFS, KMP, LIS, and Min-Heap.
- **Create / Dry-Run**: Paste a LeetCode `Solution` class or function, provide a test case and constraints, and step through execution locally.
- **Multi-Language Support**: Python 3 (line-by-line `sys.settrace` + local variables), JavaScript & TypeScript (Node), and local compiled/interpreted adapters for C++, Java, Go, Swift, and Ruby.
- **2D SVG + Optional 3D Three.js**: Minimalist monochrome arrays, matrices, heaps, and 2D/3D graphs.
- **Local Storage**: Save and revisit visualizations (e.g., LeetCode 400) on your machine—zero auth, zero telemetry, zero remote calls.

## Development

```bash
npm install
npm run typecheck
npm run test:unit
npm run test:integration
npm run build
npm run test:e2e
```

## Build macOS `.app`

```bash
npm run pack:mac
```

The `.app` bundle is output to `release/mac-arm64/Algo Visualizer.app` (or `release/mac/`), which you can drag into `/Applications` and add to your Dock.
