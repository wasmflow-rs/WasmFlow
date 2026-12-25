# WasmFlow

Faithful Rust + WebAssembly rebuild of [`xyflow/xyflow`](https://github.com/xyflow/xyflow) with **zero D3** and **zero Zustand** runtime dependencies.

## Architecture

```mermaid
flowchart LR
  Core["crates/wasmflow-core\n(Pure Rust engine)"] --> Wasm["crates/wasmflow-wasm\n(wasm-bindgen bridge)"]
  Wasm --> Sys["packages/system\n(@wasmflow/system · Native DOM adapters)"]
  Sys --> React["packages/react\n(@wasmflow/react · useSyncExternalStore)"]
  React --> Gallery["examples/gallery\n(15 interactive demos)"]
```

- **`crates/wasmflow-core`**: Pure Rust graph store, `SpatialGrid` (256px uniform spatial hash), all 5 SVG edge path generators (Bezier, SimpleBezier, SmoothStep, Step, Straight), changesets, subflow topological adoption, `zIndexMode` (`auto`/`basic`/`manual`), parent auto-expansion, deterministic marker IDs, ARIA defaults, and state machines for PanZoom (cubic ease + linear & van Wijk/Nuij smooth transitions), Drag, Connections, NodeResizer, and MiniMap.
- **`crates/wasmflow-wasm`**: `wasm-bindgen` exports exposing stateless functions and the stateful `WasmFlowEngine`.
- **`packages/system` (`@wasmflow/system`)**: TypeScript SDK wrapping the compiled `.wasm` bindings with thin native `PointerEvent`/`WheelEvent`/`RAF` DOM adapters and `.wasm-flow` CSS stylesheets (light/dark/system themes).
- **`packages/react` (`@wasmflow/react`)**: Full-parity React components and hooks (`WasmFlow`/`ReactFlow`, `WasmFlowProvider`/`ReactFlowProvider`, `Handle`, `Background`, `Controls`, `MiniMap`, `NodeResizer`, `NodeResizeControl`, `ResizeControlLine`, `NodeToolbar`, `EdgeToolbar`, `EdgeLabelRenderer`, `ViewportPortal`, `Panel`, `useWasmFlow`/`useReactFlow`, `useNodesData`, `useNodeConnections`, etc.).
- **`examples/gallery`**: Vite + React interactive gallery showcasing 15 demos including a configurable 200–2,000 node WASM `SpatialGrid` stress benchmark.

## Prerequisites

- Rust toolchain with `wasm32-unknown-unknown` target
- `wasm-bindgen` CLI `0.2.130` (matches pinned crate version)
- Node.js 20+ and `pnpm`

## Commands

```bash
# 1. Install JS workspace dependencies
pnpm install

# 2. Build Rust -> WebAssembly (outputs packages/system/pkg/)
pnpm run build:wasm

# 3. Run Rust unit tests & clippy lints
pnpm run test:rust
pnpm run lint:rust

# 4. Run Vitest parity & React integration tests against real WASM
pnpm run test:js

# 5. Typecheck & build all packages + examples gallery
pnpm run typecheck
pnpm run build

# 6. Start interactive gallery dev server
pnpm run dev
```

## Quick Start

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
        onConnect={(c) => setEdges((eds) => addEdge(c, eds))}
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
