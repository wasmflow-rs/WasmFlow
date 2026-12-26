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

## Measured Baseline Results

Environment: Node `v26.15.1` (`linux/x64`), `packages/system/pkg/wasmflow_wasm_bg.wasm` = **664,078 bytes** (`648.5 KiB` raw) / **262,370 bytes** (`256.2 KiB` gzipped), `wasmflow_wasm.js` = **76,085 bytes** (`74.3 KiB` raw), initial linear memory = **1,114,112 bytes** (`1.06 MiB`), `--expose-gc: no`.

### Native Rust Core (`wasmflow-core`, `--release`)

| Nodes | Edges | Subflow Children | Adopt + SpatialGrid (ms) | Cull avg / p50 / p95 (ms) | Avg Visible (N / E) | Batch Bezier (ms) | Batch SmoothStep (ms) | MiniMap Layout (ms) |
| ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 1000 | 1500 | 100 | 7.726 | 0.169 / 0.167 / 0.179 | 36.9 / 91.4 | 0.845 | 1.294 | 0.083 |
| 5000 | 7500 | 500 | 27.126 | 1.001 / 0.983 / 1.109 | 38.1 / 100.1 | 4.371 | 6.547 | 0.516 |
| 10000 | 15000 | 1000 | 55.380 | 2.049 / 2.056 / 2.149 | 37.0 / 74.8 | 8.781 | 10.543 | 1.169 |

### Node WASM vs Pure-JS Baseline

#### 1. Graph Adoption (`setNodes` + `setEdges` vs JS linear adopt)

| Nodes | Edges | Subflow Children | WASM (ms) | Pure JS (ms) | Ratio (JS/WASM) |
| ---: | ---: | ---: | ---: | ---: | ---: |
| 1000 | 1500 | 100 | 23.360 | 5.252 | 0.22x |
| 5000 | 7500 | 500 | 71.726 | 20.076 | 0.28x |
| 10000 | 15000 | 1000 | 137.670 | 32.368 | 0.24x |

#### 2. Viewport Culling (60 pan/zoom frames: `SpatialGrid` vs JS O(N) `getNodesInside`)

| Nodes | Avg Visible (WASM / JS) | WASM avg / p95 (ms) | Pure JS avg / p95 (ms) | Speedup (JS/WASM) |
| ---: | ---: | ---: | ---: | ---: |
| 1000 | 36.9 / 36.9 | 0.059 / 0.073 | 0.026 / 0.035 | 0.45x |
| 5000 | 38.1 / 38.1 | 0.115 / 0.152 | 0.126 / 0.143 | 1.10x |
| 10000 | 37.0 / 37.0 | 0.216 / 0.287 | 0.157 / 0.162 | 0.73x |

#### 3. Batch SVG Edge Path Generation (all edges, per-call API)

| Edges | Bezier WASM (ms) | Bezier JS (ms) | Ratio (JS/WASM) | SmoothStep WASM (ms) | SmoothStep JS (ms) | Ratio (JS/WASM) |
| ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 1500 | 6.852 | 1.645 | 0.24x | 6.269 | 2.393 | 0.38x |
| 7500 | 16.908 | 2.288 | 0.14x | 19.392 | 3.522 | 0.18x |
| 15000 | 31.967 | 3.065 | 0.10x | 34.890 | 6.940 | 0.20x |

#### 4. Full 60-Frame Interactive Pan/Zoom Loop (`setViewport` + nodes + edges + MiniMap)

| Nodes | Avg Vis Edges | WASM avg / p95 (ms) | WASM max FPS | Pure JS avg / p95 (ms) | JS max FPS | Ratio (JS/WASM) |
| ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 1000 | 91.4 | 1.191 / 1.524 | 839.5 | 0.327 / 0.554 | 3056.7 | 0.27x |
| 5000 | 100.1 | 4.752 / 4.936 | 210.5 | 0.752 / 1.130 | 1329.9 | 0.16x |
| 10000 | 74.8 | 10.013 / 10.876 | 99.9 | 1.238 / 1.448 | 808.0 | 0.12x |

#### 5. Memory Footprint

| Nodes | WASM Linear Before | WASM Linear After Adopt | WASM Delta | WASM Peak | JS Heap Delta (WASM adopt) | JS Heap Delta (JS adopt) |
| ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 1000 | 1.06 MiB | 7.50 MiB | 6.44 MiB | 7.50 MiB | 1.38 MiB | 9.20 MiB |
| 5000 | 7.50 MiB | 35.38 MiB | 27.88 MiB | 35.38 MiB | 9.78 MiB | 17.03 MiB |
| 10000 | 35.38 MiB | 69.69 MiB | 34.31 MiB | 69.69 MiB | 11.98 MiB | 54.47 MiB |

### Key Takeaways

- **Visible-set parity:** Rust, WASM, and pure-JS produce identical average visible node/edge counts across all 60 frames (`36.9 / 91.4`, `38.1 / 100.1`, `37.0 / 74.8`).
- **Interactive headroom:** Even at 10,000 nodes / 15,000 edges, the full WASM frame loop stays under the 16.6 ms 60 FPS budget (`10.013 ms` avg / `10.876 ms` p95 / `99.9` simulated max FPS).
- **Where overhead actually lives:** Most of the gap between WASM and pure-JS in Node comes from `serde-wasm-bindgen` JS↔WASM serialization and object allocation, not core geometry math:
  - `setNodes` / `setEdges` serializes full node/edge arrays across the boundary.
  - `computeMiniMapLayout` serializes all `N` node rectangles back to JS on every frame.
  - Per-edge `getBezierPath` / `getSmoothStepPath` pays a boundary crossing per edge.
  - `get_nodes_inside` still scans `node_lookup.values()` even when `spatial_grid` is present (to preserve `force_initial_render` for unmeasured nodes and actively dragged nodes).
- **Release profile note:** `[profile.release]` uses `opt-level = "z"` to minimize `.wasm` download size, trading peak native/WASM throughput for bundle footprint.
- **V8 GC note:** Without `--expose-gc`, V8 may garbage-collect mid-measurement (producing noisy or even negative `JS Heap Delta` values); pass `--expose-gc` for deterministic heap deltas. `WebAssembly.Memory` grows monotonically and never shrinks back to the host.
