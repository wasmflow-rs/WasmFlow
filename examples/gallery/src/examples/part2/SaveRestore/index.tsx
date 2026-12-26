import { useCallback } from 'react';
import {
  WasmFlow,
  WasmFlowProvider,
  addEdge,
  useNodesState,
  useEdgesState,
  type ColorMode,
  type Connection,
  type Edge,
  type Node,
} from '@wasmflow-rs/react';

import Controls from './Controls';

const initialNodes: Node[] = [
  { id: '1', data: { label: 'Node 1' }, position: { x: 100, y: 100 } },
  { id: '2', data: { label: 'Node 2' }, position: { x: 100, y: 200 } },
];

const initialEdges: Edge[] = [{ id: 'e1-2', source: '1', target: '2' }];

const SaveRestore = ({ colorMode }: { colorMode: ColorMode }) => {
  const [nodes, setNodes, onNodesChange] = useNodesState<Node>(initialNodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState<Edge>(initialEdges);
  const onConnect = useCallback(
    (params: Connection | Edge) => setEdges((eds) => addEdge(params, eds)),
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
        colorMode={colorMode}
      >
        <Controls setNodes={setNodes} setEdges={setEdges} />
      </WasmFlow>
    </WasmFlowProvider>
  );
};

export default SaveRestore;
