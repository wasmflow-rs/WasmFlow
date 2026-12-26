import { useCallback } from 'react';
import {
  addEdge,
  Background,
  MarkerType,
  MiniMap,
  useEdgesState,
  useNodesState,
  WasmFlow,
  WasmFlowProvider,
  type Connection,
  type Edge,
  type Node,
} from '@wasmflow-rs/react';

import './multiflows.css';

const initialNodes: Node[] = [
  { id: '1', type: 'input', data: { label: 'Node 1' }, position: { x: 250, y: 5 } },
  { id: '2', data: { label: 'Node 2' }, position: { x: 100, y: 100 } },
  { id: '3', data: { label: 'Node 3' }, position: { x: 400, y: 100 } },
  { id: '4', data: { label: 'Node 4' }, position: { x: 400, y: 200 } },
];

const initialEdges: Edge[] = [
  {
    id: 'e1-2',
    source: '1',
    target: '2',
    animated: true,
    markerEnd: { type: MarkerType.Arrow },
  },
  { id: 'e1-3', source: '1', target: '3' },
];

function Flow({ id, colorMode }: { id: string; colorMode: 'light' | 'dark' }) {
  const [nodes, , onNodesChange] = useNodesState<Node>(initialNodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState<Edge>(initialEdges);

  const onConnect = useCallback(
    (params: Edge | Connection) => setEdges((eds) => addEdge(params, eds)),
    [setEdges],
  );

  return (
    <WasmFlowProvider>
      <WasmFlow
        nodes={nodes}
        edges={edges}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        onConnect={onConnect}
        id={id}
        colorMode={colorMode}
      >
        <Background />
        <MiniMap />
      </WasmFlow>
    </WasmFlowProvider>
  );
}

export default function MultiFlowsExample({ colorMode }: { colorMode: 'light' | 'dark' }) {
  return (
    <div className="wf-p2-multiflows">
      <Flow id="flow-a" colorMode={colorMode} />
      <Flow id="flow-b" colorMode={colorMode} />
    </div>
  );
}
