import { useCallback, type MouseEvent } from 'react';
import {
  addEdge,
  ConnectionMode,
  Controls,
  useEdgesState,
  useNodesState,
  WasmFlow,
  WasmFlowProvider,
  type Connection,
  type Edge,
  type Node,
  type WasmFlowInstance,
} from '@wasmflow-rs/react';

import Sidebar from './Sidebar';
import './provider.css';

const onNodeClick = (_: MouseEvent, node: Node) => console.log('click', node);
const onInit = (instance: WasmFlowInstance) => console.log('pane ready:', instance);

const initialNodes: Node[] = [
  { id: '1', type: 'input', data: { label: 'Node 1' }, position: { x: 250, y: 5 } },
  { id: '2', data: { label: 'Node 2' }, position: { x: 100, y: 100 } },
  { id: '3', data: { label: 'Node 3' }, position: { x: 400, y: 100 } },
  { id: '4', data: { label: 'Node 4' }, position: { x: 400, y: 200 } },
];

const initialEdges: Edge[] = [
  { id: 'e1-2', source: '1', target: '2', animated: true },
  { id: 'e1-3', source: '1', target: '3' },
];

export default function ProviderExample({ colorMode }: { colorMode: 'light' | 'dark' }) {
  const [nodes, , onNodesChange] = useNodesState<Node>(initialNodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState<Edge>(initialEdges);

  const onConnect = useCallback(
    (params: Edge | Connection) => setEdges((els) => addEdge(params, els)),
    [setEdges],
  );

  return (
    <div className={`wf-p2-providerflow${colorMode === 'dark' ? ' wf-p2-providerflow--dark' : ''}`}>
      <WasmFlowProvider>
        <Sidebar />
        <div className="wf-p2-provider-wrapper">
          <WasmFlow
            nodes={nodes}
            edges={edges}
            onNodesChange={onNodesChange}
            onEdgesChange={onEdgesChange}
            onNodeClick={onNodeClick}
            onConnect={onConnect}
            onInit={onInit}
            connectionMode={ConnectionMode.Loose}
            colorMode={colorMode}
          >
            <Controls />
          </WasmFlow>
        </div>
      </WasmFlowProvider>
    </div>
  );
}
