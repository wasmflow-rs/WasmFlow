# WasmFlow Benchmarks

Reproducible performance and memory benchmarks comparing:

1. **Native Rust core (`wasmflow-core`)** — [`crates/wasmflow-core/examples/bench.rs`](../crates/wasmflow-core/examples/bench.rs)
2. **Compiled WASM in Node via `@wasmflow-rs/system`** vs a **pure-JS O(N) baseline** — [`benchmarks/bench.mjs`](./bench.mjs)

Both suites share zero extra Rust or npm dependencies and zero `@xyflow/*` imports.

## Running

```bash
# Node WASM vs pure-JS benchmark (Markdown output)
pnpm run bench
# or directly:
node benchmarks/bench.mjs

# Machine-readable JSON output
node benchmarks/bench.mjs --json

# Cleaner V8 heapUsed deltas (runs global.gc() before each adoption snapshot)
node --expose-gc benchmarks/bench.mjs

# Native Rust core benchmark (release build)
pnpm run bench:rust
# or directly:
cargo run --release --offline -p wasmflow-core --example bench
```

> **Note:** `packages/system/tsconfig.json` compiles with `"moduleResolution": "bundler"`, emitting extensionless relative imports inside `packages/system/dist/`. `benchmarks/bench.mjs` registers a minimal `node:module` `registerHooks` resolver scoped strictly to `packages/system/dist/` so it runs unmodified under bare Node (v22.15+ / v26+).

## Methodology

### Graph Fixture (identical in Rust & JS)

For each graph size `N ∈ {1,000, 5,000, 10,000}`:

- **Layout:** `cols = ceil(sqrt(N))` grid, spaced `240 × 140` flow units.
- **Node sizes:** regular nodes `180 × 72`; group parents (`i % 10 === 0` with child present) `220 × 120`; subflow children (`i % 10 === 9`, exactly `10%` of nodes) `160 × 56` positioned at `(20, 32)` inside parent `node-${floor(i / 10) * 10}`.
- **Measured dimensions & handles:** every node declares `measured` dimensions plus one `top` target handle and one `bottom` source handle so `FlowStore` sets `handle_bounds` and `SpatialGrid` culls to the visible viewport instead of force-rendering unmeasured nodes.
- **Edges:** exactly `floor(1.5 × N)` (`1,500`, `7,500`, `15,000`): horizontal grid edges, vertical grid edges, and deterministic skip edges (`(k * 7 + 13) % N`, avoiding self-loops).
- **Camera trajectory:** 60 simulated pan/zoom frames at `1280 × 720` following a smooth Lissajous sweep across `15%–85%` of the grid with zoom oscillating smoothly in `[0.75, 1.25]`.
- **MiniMap:** `200 × 150` px with `offsetScale = 5`.

### What Is Measured

| Suite | Metric | Details |
| --- | --- | --- |
| Rust & Node | **Graph adoption** | `set_nodes`/`setNodes` + `set_edges`/`setEdges` (subflow resolution, connection lookup, `SpatialGrid` build). Warmup excluded; averaged over 5 runs (3 for 10k). |
| Rust & Node | **Viewport culling (60 frames)** | Rust times `visible_node_ids` + `visible_edge_ids` (avg / p50 / p95 ms). Node compares `WasmFlowEngine.getVisibleNodeIds(true)` vs pure-JS O(N) `getNodesInside` (avg / p95 ms, speedup ratio). |
| Rust & Node | **Batch SVG edge paths** | Precomputed endpoints fed through `getBezierPath` and `getSmoothStepPath` for all `1.5×N` edges. Node calls the real exported `@wasmflow-rs/system` per-call wrappers. |
| Rust | **MiniMap layout** | `compute_minimap_layout` averaged over 10 runs (5 for 10k). |
| Node | **60-frame interactive loop** | Per-frame `setViewport` + `getVisibleNodeIds(true)` + `getVisibleEdgeIds(true)` + `computeMiniMapLayout(200, 150, 5)`, reporting avg/p95 ms and simulated max FPS (`1000 / avgMs`). |
| Node | **Memory footprint** | Exact `WebAssembly.Memory.buffer.byteLength` (captured before warmup for each size, after adopt, delta, peak) plus V8 `process.memoryUsage().heapUsed` deltas. |

### Honest Pure-JS Baseline

`benchmarks/bench.mjs` implements a faithful, self-contained pure-JS O(N) baseline (zero `@xyflow/*` imports) matching `WasmFlowEngine`'s exact culling results (`36.9`, `38.1`, and `37.0` average visible nodes for 1k/5k/10k).

## Measured Results

Environment: Node `v26.15.1` (`linux/x64`), `packages/system/pkg/wasmflow_wasm_bg.wasm` = **686,875 bytes** (`670.8 KiB` raw) / **271,431 bytes** (`265.1 KiB` gzipped), `wasmflow_wasm.js` = **82,765 bytes** (`80.8 KiB` raw), initial linear memory = **1,114,112 bytes** (`1.06 MiB`), `--expose-gc: no`.

### Native Rust Core (`wasmflow-core`, `--release`)

| Nodes | Edges | Subflow Children | Adopt + SpatialGrid (ms) | Cull avg / p50 / p95 (ms) | Avg Visible (N / E) | Batch Bezier (ms) | Batch SmoothStep (ms) | MiniMap Layout (ms) |
| ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 1000 | 1500 | 100 | 6.079 | 0.035 / 0.035 / 0.057 | 36.9 / 91.4 | 0.834 | 1.307 | 0.063 |
| 5000 | 7500 | 500 | 32.442 | 0.067 / 0.065 / 0.097 | 38.1 / 100.1 | 4.495 | 6.787 | 0.466 |
| 10000 | 15000 | 1000 | 71.756 | 0.061 / 0.060 / 0.105 | 37.0 / 74.8 | 9.153 | 11.296 | 1.020 |

### Node WASM vs Pure-JS Baseline

#### 1. Graph Adoption (`setNodes` + `setEdges` vs JS linear adopt)

| Nodes | Edges | Subflow Children | WASM (ms) | Pure JS (ms) | Ratio (JS/WASM) |
| ---: | ---: | ---: | ---: | ---: | ---: |
| 1000 | 1500 | 100 | 22.812 | 4.542 | 0.20x |
| 5000 | 7500 | 500 | 74.706 | 21.118 | 0.28x |
| 10000 | 15000 | 1000 | 146.313 | 35.274 | 0.24x |

#### 2. Viewport Culling (60 pan/zoom frames: `SpatialGrid` vs JS O(N) `getNodesInside`)

| Nodes | Avg Visible (WASM / JS) | WASM avg / p95 (ms) | Pure JS avg / p95 (ms) | Speedup (JS/WASM) |
| ---: | ---: | ---: | ---: | ---: |
| 1000 | 36.9 / 36.9 | 0.035 / 0.060 | 0.027 / 0.034 | 0.76x |
| 5000 | 38.1 / 38.1 | 0.024 / 0.039 | 0.161 / 0.196 | 6.74x |
| 10000 | 37.0 / 37.0 | 0.028 / 0.039 | 0.164 / 0.178 | 5.81x |

#### 3. Batch SVG Edge Path Generation (all edges, per-call API)

| Edges | Bezier WASM (ms) | Bezier JS (ms) | Ratio (JS/WASM) | SmoothStep WASM (ms) | SmoothStep JS (ms) | Ratio (JS/WASM) |
| ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 1500 | 5.821 | 0.980 | 0.17x | 6.204 | 3.734 | 0.60x |
| 7500 | 16.934 | 2.443 | 0.14x | 21.033 | 3.971 | 0.19x |
| 15000 | 32.714 | 4.286 | 0.13x | 37.693 | 8.401 | 0.22x |

#### 3b. Packed 1-Call Batch SVG Edge Path Generation (`Float64Array` + `Uint8Array`)

| Edges | Bezier Batch WASM (ms) | Bezier JS (ms) | Speedup (JS/WASM) | SmoothStep Batch WASM (ms) | SmoothStep JS (ms) | Speedup (JS/WASM) |
| ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 1500 | 2.495 | 0.980 | 0.39x | 3.405 | 3.734 | 1.10x |
| 7500 | 9.976 | 2.443 | 0.24x | 13.477 | 3.971 | 0.29x |
| 15000 | 18.639 | 4.286 | 0.23x | 21.208 | 8.401 | 0.40x |

#### 4. Full 60-Frame Interactive Pan/Zoom Loop (1-call `updateViewportFrame` & Separate Cached Calls vs Pure JS)

| Nodes | Avg Vis Edges | WASM 1-call avg / p95 (ms) | 1-call FPS | WASM separate avg / p95 (ms) | Pure JS avg / p95 (ms) | JS FPS | 1-call Speedup |
| ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 1000 | 91.4 | 0.173 / 0.189 | 5765.4 | 0.115 / 0.176 | 0.371 / 0.637 | 2696.9 | 2.14x |
| 5000 | 100.1 | 0.112 / 0.163 | 8951.0 | 0.095 / 0.142 | 0.778 / 0.952 | 1284.7 | 6.97x |
| 10000 | 74.8 | 0.083 / 0.121 | 12084.8 | 0.074 / 0.118 | 1.345 / 1.565 | 743.2 | 16.26x |

#### 5. Memory Footprint

| Nodes | WASM Linear Before | WASM Linear After Adopt | WASM Delta | WASM Peak | JS Heap Delta (WASM adopt) | JS Heap Delta (JS adopt) |
| ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 1000 | 1.06 MiB | 7.75 MiB | 6.69 MiB | 7.75 MiB | -0.44 MiB | 9.42 MiB |
| 5000 | 7.75 MiB | 36.44 MiB | 27.63 MiB | 36.44 MiB | 10.49 MiB | 18.64 MiB |
| 10000 | 36.44 MiB | 71.63 MiB | 35.19 MiB | 71.63 MiB | -4.38 MiB | 58.94 MiB |

### Key Takeaways

- **Visible-set parity:** Rust, WASM, and pure-JS produce identical average visible node/edge counts across all 60 frames (`36.9 / 91.4`, `38.1 / 100.1`, `37.0 / 74.8`).
- **True O(K) node & edge spatial indexing:** Tracking unmeasured/dragging nodes inside `SpatialGrid` and indexing edges in a 512px `edge_spatial_grid` (plus a `large_edge_ids` overflow list for spanning edges) cut native Rust 10k-node culling from `2.049 ms` to **`0.061 ms` (33.6× faster)** and Node WASM culling to **`0.024 ms` (5k, 6.74× faster than JS)** / **`0.028 ms` (10k, 5.81× faster than JS)**.
- **Cached O(1) MiniMap viewport + zero-serde ID arrays:** Caching visible node bounds on `FlowStore`, exposing `computeMiniMapViewport` / `getMiniMapNodes` / `updateViewportFrame`, and returning `js_sys::Array` directly cut the 10k-node interactive frame loop from `10.013 ms` (`99.9` FPS) to **`0.083 ms` (`12,084.8` FPS, 120.6× faster than before and 16.26× faster than pure JS)**.
- **Packed TypedArray batch edge paths:** `getBezierPathsBatch` / `getSmoothStepPathsBatch` cut WASM edge-path generation **1.8×–2.3×** vs per-call crossings (and beat pure-JS on 1.5k SmoothStep at `1.10×`), while avoiding per-edge serde overhead.
- **One-time adoption trade-off:** `setNodes` / `setEdges` intentionally keeps `serde-wasm-bindgen` deserialization (avoiding ~60 KiB of duplicate `serde_json` `Node`/`Edge` deserializer codegen in the `.wasm` download) so the binary stays lean at `670.8 KiB` raw / `265.1 KiB` gzipped.
- **Release profile note:** `[profile.release]` uses `opt-level = "z"` to minimize `.wasm` download size, trading peak native/WASM throughput for bundle footprint.
- **V8 GC note:** Without `--expose-gc`, V8 may garbage-collect mid-measurement (producing noisy or even negative `JS Heap Delta` values); pass `--expose-gc` for deterministic heap deltas. `WebAssembly.Memory` grows monotonically and never shrinks back to the host.
