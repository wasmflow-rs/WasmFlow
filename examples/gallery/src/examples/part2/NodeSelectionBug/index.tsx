import { useRef } from 'react';
import { useNodesState, WasmFlow, WasmFlowProvider, type Node } from '@wasmflow-rs/react';

function NodeSelectionBug({ colorMode }: { colorMode: 'light' | 'dark' }) {
  const [nodes, setNodes, onNodesChange] = useNodesState<Node>([
    {
      id: '0',
      position: { x: 0, y: 0 },
      data: { label: 'Rectangle Select Me First' },
    },
  ]);
  const id = useRef(0);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', width: '100%', height: '100%' }}>
      <div style={{ padding: '6px 10px' }}>
        <button
          type="button"
          onClick={() =>
            setNodes((current) => [
              ...current.map((node) => ({ ...node, selected: false })),
              {
                id: (++id.current).toString(),
                position: { x: -100, y: 100 * Math.floor((id.current + 1) / 2) },
                data: { label: `Button Node ${id.current}` },
                selected: true,
              },
              {
                id: (++id.current).toString(),
                position: { x: 100, y: (100 * id.current) / 2 },
                data: { label: `Button Node ${id.current}` },
                selected: true,
              },
            ])
          }
        >
          Click me to add nodes that are already selected.
        </button>
      </div>
      <div style={{ flex: 1, minHeight: 0 }}>
        <WasmFlow nodes={nodes} onNodesChange={onNodesChange} colorMode={colorMode} fitView />
      </div>
    </div>
  );
}

export default function NodeSelectionBugExample({ colorMode }: { colorMode: 'light' | 'dark' }) {
  return (
    <WasmFlowProvider>
      <NodeSelectionBug colorMode={colorMode} />
    </WasmFlowProvider>
  );
}
