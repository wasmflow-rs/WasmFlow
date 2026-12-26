import { useCallback, useState, type ChangeEventHandler } from 'react';
import {
  Background,
  Controls,
  MiniMap,
  Panel,
  Position,
  WasmFlow,
  WasmFlowProvider,
  addEdge,
  useEdgesState,
  useNodesState,
  type Edge,
  type Node,
  type OnConnect,
  type ZIndexMode,
} from '@wasmflow-rs/react';

const nodeDefaults = {
  sourcePosition: Position.Right,
  targetPosition: Position.Left,
};

const initialNodes: Node[] = [
  { id: 'A', type: 'input', position: { x: 0, y: 150 }, data: { label: 'A' }, ...nodeDefaults },
  { id: 'B', position: { x: 250, y: 0 }, data: { label: 'B' }, ...nodeDefaults },
  { id: 'C', position: { x: 250, y: 150 }, data: { label: 'C' }, ...nodeDefaults },

  { id: 'D', position: { x: 0, y: 300 }, width: 200, height: 200, data: { label: 'D' }, ...nodeDefaults },
  { id: 'E', parentId: 'D', position: { x: 10, y: 10 }, data: { label: 'E' }, ...nodeDefaults },

  { id: 'F', position: { x: 250, y: 300 }, width: 200, height: 200, data: { label: 'F' }, ...nodeDefaults },
  { id: 'G', parentId: 'F', position: { x: 10, y: 10 }, data: { label: 'G' }, ...nodeDefaults },

  { id: 'H', position: { x: 500, y: 300 }, width: 200, height: 200, data: { label: 'H' }, ...nodeDefaults },
  { id: 'I', parentId: 'H', position: { x: 10, y: 10 }, data: { label: 'I' }, ...nodeDefaults },
];

const initialEdges: Edge[] = [
  { id: 'A-B', source: 'A', target: 'B' },
  { id: 'A-C', source: 'A', target: 'C' },
];

function ZIndexModeFlow({ colorMode }: { colorMode: 'light' | 'dark' }) {
  const [zIndexMode, setZIndexMode] = useState<ZIndexMode>('auto');
  const [nodes, , onNodesChange] = useNodesState(initialNodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState(initialEdges);

  const onConnect: OnConnect = useCallback(
    (params) => setEdges((eds) => addEdge(params, eds) as Edge[]),
    [setEdges],
  );

  const onChange: ChangeEventHandler<HTMLSelectElement> = (evt) =>
    setZIndexMode(evt.target.value as ZIndexMode);

  return (
    <WasmFlow
      nodes={nodes}
      edges={edges}
      onNodesChange={onNodesChange}
      onEdgesChange={onEdgesChange}
      onConnect={onConnect}
      zIndexMode={zIndexMode}
      colorMode={colorMode}
      fitView
    >
      <MiniMap />
      <Background />
      <Controls />

      <Panel position="top-right">
        <div className="hud-panel">
          <label htmlFor="wf-p2-zindexmode-select" style={{ fontWeight: 500 }}>
            zIndexMode
          </label>
          <select
            id="wf-p2-zindexmode-select"
            value={zIndexMode}
            onChange={onChange}
            data-testid="zindexmode-select"
          >
            <option value="manual">manual</option>
            <option value="basic">basic</option>
            <option value="auto">auto</option>
          </select>
        </div>
      </Panel>
    </WasmFlow>
  );
}

export function ZIndexModeExample({ colorMode }: { colorMode: 'light' | 'dark' }) {
  return (
    <WasmFlowProvider>
      <ZIndexModeFlow colorMode={colorMode} />
    </WasmFlowProvider>
  );
}
