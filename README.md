# WasmFlow

[![wasmflow-core on crates.io](https://img.shields.io/crates/v/wasmflow-core.svg?label=wasmflow-core)](https://crates.io/crates/wasmflow-core)
[![wasmflow-core docs.rs](https://img.shields.io/docsrs/wasmflow-core)](https://docs.rs/wasmflow-core)
[![wasmflow-wasm on crates.io](https://img.shields.io/crates/v/wasmflow-wasm.svg?label=wasmflow-wasm)](https://crates.io/crates/wasmflow-wasm)
[![@wasmflow-rs/system on npm](https://img.shields.io/npm/v/%40wasmflow-rs%2Fsystem.svg?label=%40wasmflow-rs%2Fsystem)](https://www.npmjs.com/package/@wasmflow-rs/system)
[![@wasmflow-rs/react on npm](https://img.shields.io/npm/v/%40wasmflow-rs%2Freact.svg?label=%40wasmflow-rs%2Freact)](https://www.npmjs.com/package/@wasmflow-rs/react)
[![@wasmflow-rs/svelte on npm](https://img.shields.io/npm/v/%40wasmflow-rs%2Fsvelte.svg?label=%40wasmflow-rs%2Fsvelte)](https://www.npmjs.com/package/@wasmflow-rs/svelte)
[![@wasmflow-rs/vue on npm](https://img.shields.io/npm/v/%40wasmflow-rs%2Fvue.svg?label=%40wasmflow-rs%2Fvue)](https://www.npmjs.com/package/@wasmflow-rs/vue)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

Faithful Rust + WebAssembly rebuild of [`xyflow/xyflow`](https://github.com/xyflow/xyflow) with **zero D3**, **zero Zustand**, **zero `@vueuse/core`**, and **zero `@svelte-put/shortcut`** runtime dependencies.

## Architecture

```mermaid
flowchart LR
  Core["crates/wasmflow-core (Pure Rust Engine)"] --> Wasm["crates/wasmflow-wasm (wasm-bindgen 0.2.130)"]
  Wasm --> Sys["packages/system (@wasmflow-rs/system)"]
  Sys --> React["packages/react (@wasmflow-rs/react)"]
  Sys --> Svelte["packages/svelte (@wasmflow-rs/svelte)"]
  Sys --> Vue["packages/vue (@wasmflow-rs/vue)"]
  React --> Gallery["examples/gallery (69 React demos)"]
  Svelte --> SvelteGallery["examples/svelte-gallery (31 Svelte demos)"]
  Vue --> VueGallery["examples/vue-gallery (37 Vue demos)"]
  React --> Astro["examples/astro-example (Astro example)"]
  Svelte --> Astro
```

### Packages & Crates

- **`crates/wasmflow-core`**: Pure Rust graph store, `SpatialGrid` (256px uniform spatial hash), all 5 SVG edge path generators (Bezier, SimpleBezier, SmoothStep, Step, Straight), changesets, subflow topological adoption, `zIndexMode` (`auto` / `basic` / `manual`), parent auto-expansion, deterministic marker IDs, ARIA defaults, error messages (`error001`–`error016`), and state machines for PanZoom (cubic ease + linear and van Wijk/Nuij smooth transitions), Drag, Connections, NodeResizer, and MiniMap.
- **`crates/wasmflow-wasm`**: `wasm-bindgen` bindings exposing stateless functions and the stateful `WasmFlowEngine`.
- **`packages/system` (`@wasmflow-rs/system`)**: TypeScript SDK wrapping the compiled `.wasm` module with native `Wasm*` DOM adapters and flat `.wasm-flow*` CSS stylesheets (`base.css`, `style.css`, `xy-theme.css`, `node-resizer.css`).
- **`packages/react` (`@wasmflow-rs/react`)**: React 18/19 bindings (`WasmFlow` / `ReactFlow`, `WasmFlowProvider` / `ReactFlowProvider`, `BatchProvider`, `Handle`, built-in edges/nodes, `Background`, `Controls`, `MiniMap`, `NodeResizer`, `NodeToolbar`, `EdgeToolbar`, `EdgeLabelRenderer`, `ViewportPortal`, `Panel`, and hooks backed by `useSyncExternalStore`).
- **`packages/svelte` (`@wasmflow-rs/svelte`)**: Svelte 5 runes bindings (`SvelteFlow` / `WasmFlow`, `SvelteFlowProvider`, `Handle`, built-in edges/nodes, `EdgeLabel`, `EdgeReconnectAnchor`, plugins, `.svelte.ts` hooks, and `portal` action).
- **`packages/vue` (`@wasmflow-rs/vue`)**: Vue 3 Composition API bindings (`VueFlow` / `WasmFlow`, `VueFlowProvider`, `Handle`, built-in edges/nodes, `EdgeText`, `EdgeLabelRenderer`, plugins, composables, and runtime prop factories).

### Examples & Galleries (137 Interactive Demos)

- **`examples/gallery`**: Vite + React interactive gallery with **69** ported upstream React demos, search/category filtering, hash deep-linking, light/dark toggle, and spatial-grid stress benchmarks.
- **`examples/svelte-gallery`**: Vite + Svelte 5 interactive gallery with **31** ported upstream Svelte demos.
- **`examples/vue-gallery`**: Vite + Vue 3 interactive gallery with **37** ported upstream Vue demos.
- **`examples/astro-example`**: Astro integration example in the pnpm workspace demonstrating `@wasmflow-rs/react` and `@wasmflow-rs/svelte` with client hydration (`client:load`) and `initWasm()`, verified with `astro build` and Playwright island hydration E2E tests.

### Verified Metrics

- **Automated tests**: **417** unit/integration tests passing (49 Rust + 61 `@wasmflow-rs/system` + 194 `@wasmflow-rs/react` + 49 `@wasmflow-rs/svelte` + 64 `@wasmflow-rs/vue`) + **21** real-Chromium Playwright E2E tests (`react`, `svelte`, `vue`, `astro`)
- **Compiled WASM binary size**: `670.8 KiB` raw (`686,875` bytes) / `265.1 KiB` gzipped (`271,431` bytes) — down `51.0%` raw from initial `1,367.6 KiB` (`1,400,467` bytes) via `strip = "debuginfo"` + Binaryen `wasm-opt -Oz`; `wasmflow_wasm.js` glue is `80.8 KiB` (`82,765` bytes, down `26.9%` from `110.5 KiB`)
- **WASM store & connection delegation**: `@wasmflow-rs/system`'s `adoptUserNodes`, `updateAbsolutePositions`, `getConnectionLookupKey`, and `getConnectionStatus` delegate to Rust/WASM (`computeAdoptedInternals`, `computeAbsolutePositions`, and connection helpers) once initialized
- **Benchmarks**: At 10k nodes / 15k edges, O(K) node/edge spatial grids + O(1) cached MiniMap viewport deliver **`0.061 ms`** native Rust culling (**33.6× faster** than before), **`0.028 ms`** Node WASM culling (**5.81× faster** than pure-JS), and **`0.083 ms`/frame** (`12,085` simulated FPS, **16.26× faster** than pure-JS / **120.6× faster** than before) in [benchmarks/README.md](benchmarks/README.md)

## Prerequisites

- Rust toolchain (`stable`) with `wasm32-unknown-unknown` target
- `wasm-bindgen` CLI `0.2.130` (matches the pinned crate version)
- Node.js 22+ (20+ supported)
- `pnpm`

## Commands

| Command | Description |
| --- | --- |
| `pnpm run build:wasm` | Build release `wasmflow-wasm` (`wasm32-unknown-unknown`) and generate `packages/system/pkg/` via `wasm-bindgen` |
| `pnpm run build:wasm:dev` | Build debug `wasmflow-wasm` and generate `packages/system/pkg/` |
| `pnpm run build` | Build WASM, `@wasmflow-rs/system`, `@wasmflow-rs/react`, `@wasmflow-rs/svelte`, `@wasmflow-rs/vue`, and all 3 Vite galleries |
| `pnpm run build:astro` | Build the Astro example (`examples/astro-example`) with telemetry disabled |
| `pnpm run typecheck` | Build `@wasmflow-rs/system` and typecheck all framework packages and galleries |
| `pnpm run test` | Run Rust workspace tests (`cargo test --workspace --offline`) and Vitest suites across all 4 JS packages |
| `pnpm run test:e2e` | Run Playwright E2E tests in Chromium across React, Svelte, Vue, and Astro (`ASTRO_TELEMETRY_DISABLED=1`) |
| `pnpm run verify:packages` | Verify npm pack tarballs, manifest refs, flat CSS invariants, and Rust crate file lists |
| `pnpm run bench` | Run Node WASM vs pure-JS benchmarks (`benchmarks/bench.mjs`; see [benchmarks/README.md](benchmarks/README.md)) |
| `pnpm run bench:rust` | Run native Rust core benchmarks (`cargo run --release --offline -p wasmflow-core --example bench`) |
| `pnpm run dev` | Start the React gallery dev server (`examples/gallery`, 69 demos) |
| `pnpm run dev:svelte` | Start the Svelte 5 gallery dev server (`examples/svelte-gallery`, 31 demos) |
| `pnpm run dev:vue` | Start the Vue 3 gallery dev server (`examples/vue-gallery`, 37 demos) |
| `pnpm run lint:rust` | Run `cargo clippy --workspace --all-targets --all-features --offline -- -D warnings` |
| `pnpm run fmt:rust` | Run `cargo fmt --all -- --check` |
| `pnpm run ci:local` | Run the full CI pipeline locally (fmt, clippy, Rust tests, build, typecheck, JS tests, packaging, Astro, Playwright E2E) |
| `pnpm run ci:local:fast` | Run the local CI pipeline without Playwright E2E (`--skip-e2e`; also honors `SKIP_E2E=1`) |
| `pnpm run release:dry-run` | Run local CI plus offline dry-run packaging checks for Rust crates and npm packages (pass `-- --online` for live registry dry-runs, `-- --skip-ci` to skip CI) |
| `pnpm run release:publish` | Publish Rust crates and npm packages locally using `cargo login` / `npm login` (requires a clean git tree; supports `-- --only=cargo|npm`) |
| `pnpm run hooks:install` | Enable the optional `.githooks/pre-push` hook that runs `node scripts/ci-local.mjs` before `git push` |

> Note: [`.github/workflows/ci.yml`](.github/workflows/ci.yml) and [`.github/workflows/release.yml`](.github/workflows/release.yml) are configured as `workflow_dispatch`-only to conserve private-repo GitHub Actions minutes. Run `pnpm run ci:local` / `pnpm run release:dry-run` locally, or re-enable `push`/`pull_request`/`tags` triggers if quota resets or the repo is made public.

## Quick Start

Initialize the WASM engine once with `await initWasm()` before mounting a flow component, and import the framework stylesheet.

### React (`@wasmflow-rs/react`)

```tsx
import { useEffect, useState } from 'react';
import {
  initWasm,
  WasmFlow,
  Background,
  Controls,
  MiniMap,
  useNodesState,
  useEdgesState,
  addEdge,
} from '@wasmflow-rs/react';
import '@wasmflow-rs/react/style.css';

export function App() {
  const [ready, setReady] = useState(false);
  const [nodes, , onNodesChange] = useNodesState([
    { id: '1', type: 'input', position: { x: 100, y: 50 }, data: { label: 'Start' } },
    { id: '2', type: 'output', position: { x: 100, y: 180 }, data: { label: 'End' } },
  ]);
  const [edges, setEdges, onEdgesChange] = useEdgesState([
    { id: 'e1-2', source: '1', target: '2', animated: true },
  ]);

  useEffect(() => {
    void initWasm().then(() => setReady(true));
  }, []);

  if (!ready) return null;

  return (
    <div style={{ width: '100vw', height: '100vh' }}>
      <WasmFlow
        nodes={nodes}
        edges={edges}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        onConnect={(connection) => setEdges((eds) => addEdge(connection, eds))}
        fitView
      >
        <Background />
        <Controls />
        <MiniMap />
      </WasmFlow>
    </div>
  );
}
```

### Svelte 5 (`@wasmflow-rs/svelte`)

```svelte
<script lang="ts">
  import { onMount } from 'svelte';
  import {
    initWasm,
    SvelteFlow,
    Background,
    Controls,
    MiniMap,
    addEdge,
    type Connection,
    type Edge,
    type Node,
  } from '@wasmflow-rs/svelte';
  import '@wasmflow-rs/svelte/style.css';

  let ready = $state(false);
  let nodes = $state.raw<Node[]>([
    { id: '1', type: 'input', position: { x: 100, y: 50 }, data: { label: 'Start' } },
    { id: '2', type: 'output', position: { x: 100, y: 180 }, data: { label: 'End' } },
  ]);
  let edges = $state.raw<Edge[]>([
    { id: 'e1-2', source: '1', target: '2', animated: true },
  ]);

  onMount(() => {
    void initWasm().then(() => {
      ready = true;
    });
  });

  function onconnect(connection: Connection) {
    edges = addEdge(connection, edges);
  }
</script>

<div style="width: 100vw; height: 100vh;">
  {#if ready}
    <SvelteFlow bind:nodes bind:edges {onconnect} fitView>
      <Background />
      <Controls />
      <MiniMap />
    </SvelteFlow>
  {/if}
</div>
```

### Vue 3 (`@wasmflow-rs/vue`)

```vue
<script setup lang="ts">
import { onMounted, ref } from 'vue';
import {
  initWasm,
  VueFlow,
  Background,
  Controls,
  MiniMap,
  addEdge,
  type Connection,
  type Edge,
  type Node,
} from '@wasmflow-rs/vue';
import '@wasmflow-rs/vue/style.css';

const ready = ref(false);
const nodes = ref<Node[]>([
  { id: '1', type: 'input', position: { x: 100, y: 50 }, data: { label: 'Start' } },
  { id: '2', type: 'output', position: { x: 100, y: 180 }, data: { label: 'End' } },
]);
const edges = ref<Edge[]>([
  { id: 'e1-2', source: '1', target: '2', animated: true },
]);

onMounted(async () => {
  await initWasm();
  ready.value = true;
});

function onConnect(connection: Connection) {
  edges.value = addEdge(connection, edges.value);
}
</script>

<template>
  <div style="width: 100vw; height: 100vh">
    <VueFlow v-if="ready" v-model:nodes="nodes" v-model:edges="edges" fit-view @connect="onConnect">
      <Background />
      <Controls />
      <MiniMap />
    </VueFlow>
  </div>
</template>
```

## Architectural Notes

- **Zero legacy runtime deps**: No D3 (`d3-zoom`, `d3-drag`, `d3-selection`), no Zustand, no `@vueuse/core`, and no `@svelte-put/shortcut`. All graph state, geometry, path generation, spatial indexing, and interaction state machines execute in Rust/WASM.
- **Native `Wasm*` DOM adapters**: `@wasmflow-rs/system` implements thin native `PointerEvent` / `WheelEvent` / `TouchEvent` / `requestAnimationFrame` adapters (`WasmPanZoom`, `WasmDrag`, `WasmHandle`, `WasmResizer`, `WasmMinimap`) with Shadow DOM support (`composedPath()` and `getRootNode()`).
- **`.wasm-flow*` CSS class prefix**: Stylesheets use the `.wasm-flow*` class prefix with flat CSS (zero `&` nesting and zero `@layer` rules) while preserving `--xy-*` CSS custom property theming tokens for light/dark/system modes.
- **`errorMessages.error013` verbatim parity note**: Both `crates/wasmflow-core/src/error.rs` and `packages/system/src/utils/constants.ts` intentionally retain the upstream `@xyflow/${lib}/dist/style.css` text verbatim in `errorMessages.error013` for exact `@xyflow/system` message parity. When using WasmFlow packages, import `@wasmflow-rs/react/style.css`, `@wasmflow-rs/svelte/style.css`, or `@wasmflow-rs/vue/style.css`.

## License

MIT — see [LICENSE](LICENSE).
