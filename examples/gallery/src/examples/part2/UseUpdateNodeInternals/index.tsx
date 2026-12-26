import { useCallback, type MouseEvent } from 'react';
import {
  Position,
  WasmFlow,
  WasmFlowProvider,
  addEdge,
  useEdgesState,
  useNodesState,
  useReactFlow,
  type Connection,
  type Edge,
  type Node,
  type NodeTypes,
} from '@wasmflow-rs/react';

import CustomNode from './CustomNode';

const initialNodes: Node[] = [
  {
    id: '1',
    type: 'custom',
    data: { label: 'Node 1' },
    position: { x: 250, y: 50 },
  },
];

const nodeTypes: NodeTypes = {
  custom: CustomNode,
};

let nextId = 5;
const getId = (): string => `${nextId++}`;

function UpdateNodeInternalsFlow({ colorMode }: { colorMode: 'light' | 'dark' }) {
  const [nodes, setNodes, onNodesChange] = useNodesState(initialNodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState<Edge>([]);
  const onConnect = useCallback(
    (params: Edge | Connection) => setEdges((els) => addEdge(params, els) as Edge[]),
    [setEdges],
  );

  const { screenToFlowPosition } = useReactFlow();

  const onPaneClick = useCallback(
    (evt: MouseEvent) =>
      setNodes((nds) =>
        nds.concat({
          id: getId(),
          position: screenToFlowPosition({ x: evt.clientX, y: evt.clientY }),
          data: { label: 'new node' },
          targetPosition: Position.Left,
          sourcePosition: Position.Right,
        }),
      ),
    [screenToFlowPosition, setNodes],
  );

  return (
    <WasmFlow
      nodes={nodes}
      edges={edges}
      onNodesChange={onNodesChange}
      onEdgesChange={onEdgesChange}
      nodeTypes={nodeTypes}
      onConnect={onConnect}
      onPaneClick={onPaneClick}
      colorMode={colorMode}
      fitView
    />
  );
}

export function UseUpdateNodeInternalsExample({ colorMode }: { colorMode: 'light' | 'dark' }) {
  return (
    <WasmFlowProvider>
      <UpdateNodeInternalsFlow colorMode={colorMode} />
    </WasmFlowProvider>
  );
}
