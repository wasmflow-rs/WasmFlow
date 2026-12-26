# `@wasmflow-rs/react`

React 18/19 bindings for **WasmFlow**, backed by Rust/WebAssembly with zero D3 and zero Zustand runtime dependencies.

## Features

- Full component suite: `WasmFlow` / `ReactFlow`, `WasmFlowProvider` / `ReactFlowProvider`, `BatchProvider`, `Handle`, built-in nodes and edges, `Background`, `Controls`, `MiniMap`, `NodeResizer`, `NodeToolbar`, `EdgeToolbar`, `EdgeLabelRenderer`, `ViewportPortal`, and `Panel`.
- Hooks backed by `useSyncExternalStore` and the shared Rust/WASM engine via `@wasmflow-rs/system`.
- Self-contained flat stylesheets (`@wasmflow-rs/react/style.css`, `@wasmflow-rs/react/base.css`, `@wasmflow-rs/react/xy-theme.css`).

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

## License

MIT
