# `wasmflow-core`

Pure-Rust core graph, geometry, edge path, store, and interaction engine for **WasmFlow** — a zero-D3, zero-Zustand rebuild of [`xyflow/xyflow`](https://github.com/xyflow/xyflow) designed to compile cleanly to both native Rust and WebAssembly (`wasm32-unknown-unknown`).

## What's Included

- **Graph Store & Subflows**: `FlowStore`, topological out-of-order subflow adoption (`adopt_user_nodes`), `zIndexMode` (`auto` / `basic` / `manual`), parent auto-expansion, and indexed connection lookups.
- **Spatial Indexing**: `SpatialGrid` (256px uniform spatial hash) for viewport culling and node intersection queries.
- **SVG Edge Path Generators**: Cubic Bezier, SimpleBezier, SmoothStep, Step, and Straight edge paths with label center calculation and collinear pruning.
- **Changeset Reducers**: Typed node and edge changeset helpers matching `@xyflow/system` semantics.
- **Interaction State Machines**: `PanZoomEngine` (linear, cubic ease, and van Wijk/Nuij smooth viewport transitions), `DragEngine`, `ConnectionEngine`, `ResizeEngine`, and MiniMap layout/pan/zoom helpers.
- **Quality Guarantees**: `#![deny(missing_docs)]` and zero `.unwrap()` / `.expect()` outside tests.

## Installation

```toml
[dependencies]
wasmflow-core = "0.1"
```

## Quick Example

```rust
use wasmflow_core::{get_bezier_path, FlowStore, Position};

let _store = FlowStore::new();
let bezier = get_bezier_path(0.0, 0.0, Position::Bottom, 120.0, 180.0, Position::Top, 0.25);
assert!(bezier.path.starts_with("M0,0 C"));
```

## License

MIT
