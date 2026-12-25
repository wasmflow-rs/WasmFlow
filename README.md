# WasmFlow

Faithful Rust + WebAssembly rebuild of [`xyflow/xyflow`](https://github.com/xyflow/xyflow) with **zero D3**, **zero Zustand**, **zero `@vueuse/core`**, and **zero `@svelte-put/shortcut`** runtime dependencies.

## Architecture

```mermaid
flowchart LR
  Core["crates/wasmflow-core (Pure Rust Engine)"] --> Wasm["crates/wasmflow-wasm (wasm-bindgen 0.2.130)"]
  Wasm --> Sys["packages/system (@wasmflow/system)"]
  Sys --> React["packages/react (@wasmflow/react)"]
  Sys --> Svelte["packages/svelte (@wasmflow/svelte)"]
  Sys --> Vue["packages/vue (@wasmflow/vue)"]
  React --> Gallery["examples/gallery (69 React demos)"]
  Svelte --> SvelteGallery["examples/svelte-gallery (31 Svelte demos)"]
  Vue --> VueGallery["examples/vue-gallery (37 Vue demos)"]
  React --> Astro["examples/astro-example (Astro template)"]
  Svelte --> Astro
```

### Packages & Crates

- **`crates/wasmflow-core`**: Pure Rust graph store, `SpatialGrid` (256px uniform spatial hash), all 5 SVG edge path generators (Bezier, SimpleBezier, SmoothStep, Step, Straight), changesets, subflow topological adoption, `zIndexMode` (`auto` / `basic` / `manual`), parent auto-expansion, deterministic marker IDs, ARIA defaults, error messages (`error001`–`error016`), and state machines for PanZoom (cubic ease + linear and van Wijk/Nuij smooth transitions), Drag, Connections, NodeResizer, and MiniMap.
- **`crates/wasmflow-wasm`**: `wasm-bindgen` bindings exposing stateless functions and the stateful `WasmFlowEngine`.
- **`packages/system` (`@wasmflow/system`)**: TypeScript SDK wrapping the compiled `.wasm` module with native `Wasm*` DOM adapters and flat `.wasm-flow*` CSS stylesheets (`base.css`, `style.css`, `xy-theme.css`, `node-resizer.css`).
- **`packages/react` (`@wasmflow/react`)**: React 18/19 bindings (`WasmFlow` / `ReactFlow`, `WasmFlowProvider` / `ReactFlowProvider`, `BatchProvider`, `Handle`, built-in edges/nodes, `Background`, `Controls`, `MiniMap`, `NodeResizer`, `NodeToolbar`, `EdgeToolbar`, `EdgeLabelRenderer`, `ViewportPortal`, `Panel`, and hooks backed by `useSyncExternalStore`).
- **`packages/svelte` (`@wasmflow/svelte`)**: Svelte 5 runes bindings (`SvelteFlow` / `WasmFlow`, `SvelteFlowProvider`, `Handle`, built-in edges/nodes, `EdgeLabel`, `EdgeReconnectAnchor`, plugins, `.svelte.ts` hooks, and `portal` action).
- **`packages/vue` (`@wasmflow/vue`)**: Vue 3 Composition API bindings (`VueFlow` / `WasmFlow`, `VueFlowProvider`, `Handle`, built-in edges/nodes, `EdgeText`, `EdgeLabelRenderer`, plugins, composables, and runtime prop factories).

### Examples & Galleries (137 Interactive Demos)

- **`examples/gallery`**: Vite + React interactive gallery with **69** ported upstream React demos, search/category filtering, hash deep-linking, light/dark toggle, and spatial-grid stress benchmarks.
- **`examples/svelte-gallery`**: Vite + Svelte 5 interactive gallery with **31** ported upstream Svelte demos.
- **`examples/vue-gallery`**: Vite + Vue 3 interactive gallery with **37** ported upstream Vue demos.
- **`examples/astro-example`**: Standalone Astro integration template demonstrating `@wasmflow/react` and `@wasmflow/svelte` with client hydration and `initWasm()` (excluded from `pnpm-workspace.yaml` as a standalone reference template).

### Verified Metrics

- **Automated tests**: **411** passing (46 Rust + 58 `@wasmflow/system` + 194 `@wasmflow/react` + 49 `@wasmflow/svelte` + 64 `@wasmflow/vue`)
- **Compiled WASM binary size**: `716.8 KiB` raw (`734,036` bytes) / `226.3 KiB` gzipped (`231,748` bytes) — down 47.6% raw / 24.8% gzipped from `1,367.6 KiB` / `300.9 KiB`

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
| `pnpm run build` | Build WASM, `@wasmflow/system`, `@wasmflow/react`, `@wasmflow/svelte`, `@wasmflow/vue`, and all 3 Vite galleries |
| `pnpm run typecheck` | Build `@wasmflow/system` and typecheck all framework packages and galleries |
| `pnpm run test` | Run Rust workspace tests (`cargo test --workspace --offline`) and Vitest suites across all 4 JS packages |
| `pnpm run dev` | Start the React gallery dev server (`examples/gallery`, 69 demos) |
| `pnpm run dev:svelte` | Start the Svelte 5 gallery dev server (`examples/svelte-gallery`, 31 demos) |
| `pnpm run dev:vue` | Start the Vue 3 gallery dev server (`examples/vue-gallery`, 37 demos) |
| `pnpm run lint:rust` | Run `cargo clippy --workspace --all-targets --all-features --offline -- -D warnings` |
| `pnpm run fmt:rust` | Run `cargo fmt --all -- --check` |

## Quick Start

Initialize the WASM engine once with `await initWasm()` before mounting a flow component, and import the framework stylesheet.

### React (`@wasmflow/react`)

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
} from '@wasmflow/react';
import '@wasmflow/react/style.css';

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

### Svelte 5 (`@wasmflow/svelte`)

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
  } from '@wasmflow/svelte';
  import '@wasmflow/svelte/style.css';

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

### Vue 3 (`@wasmflow/vue`)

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
} from '@wasmflow/vue';
import '@wasmflow/vue/style.css';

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
- **Native `Wasm*` DOM adapters**: `@wasmflow/system` implements thin native `PointerEvent` / `WheelEvent` / `TouchEvent` / `requestAnimationFrame` adapters (`WasmPanZoom`, `WasmDrag`, `WasmHandle`, `WasmResizer`, `WasmMinimap`) with Shadow DOM support (`composedPath()` and `getRootNode()`).
- **`.wasm-flow*` CSS class prefix**: Stylesheets use the `.wasm-flow*` class prefix with flat CSS (zero `&` nesting and zero `@layer` rules) while preserving `--xy-*` CSS custom property theming tokens for light/dark/system modes.
- **`errorMessages.error013` verbatim parity note**: Both `crates/wasmflow-core/src/error.rs` and `packages/system/src/utils/constants.ts` intentionally retain the upstream `@xyflow/${lib}/dist/style.css` text verbatim in `errorMessages.error013` for exact `@xyflow/system` message parity. When using WasmFlow packages, import `@wasmflow/react/style.css`, `@wasmflow/svelte/style.css`, or `@wasmflow/vue/style.css`.

## License

MIT — see [LICENSE](LICENSE).
