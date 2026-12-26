import { useCallback, useEffect, useState } from 'react';
import {
  addEdge,
  applyNodeChanges,
  Background,
  Controls,
  Position,
  useConnection,
  useEdgesState,
  useUpdateNodeInternals,
  useWasmFlow,
  WasmFlow,
  WasmFlowProvider,
  type Edge,
  type Node,
  type NodeTypes,
  type OnConnect,
  type OnNodesChange,
} from '@wasmflow-rs/react';

import MovingHandleNode from './MovingHandleNode';

export type MovingHandleNodeType = Node<Record<string, never>, 'movingHandle'>;
export type MyNode = Node | MovingHandleNodeType;

const nodeTypes: NodeTypes = {
  movingHandle: MovingHandleNode,
};

const initNodes: MyNode[] = [
  {
    id: 'input',
    type: 'input',
    data: { label: 'input' },
    position: { x: -300, y: 0 },
    sourcePosition: Position.Right,
  },
];

for (let i = 0; i < 10; i++) {
  initNodes.push({
    id: `${i}`,
    type: 'movingHandle',
    position: { x: 0, y: i * 60 },
    data: {},
  });
}

const initEdges: Edge[] = [];

function NodeUpdater() {
  const connection = useConnection();
  const { getNodes } = useWasmFlow();
  const updateNodeInternals = useUpdateNodeInternals();

  useEffect(() => {
    const startTime = Date.now();
    const nodeIds = getNodes().map((n) => n.id);
    let rafId = 0;

    function update() {
      if (Date.now() - startTime < 500) {
        updateNodeInternals(nodeIds);
        rafId = requestAnimationFrame(update);
      }
    }

    update();
    return () => {
      if (rafId) {
        cancelAnimationFrame(rafId);
      }
    };
  }, [connection.inProgress, getNodes, updateNodeInternals]);

  return null;
}

function MovingHandlesFlow({ colorMode }: { colorMode: 'light' | 'dark' }) {
  const [nodes, setNodes] = useState<MyNode[]>(initNodes);
  const onNodesChange: OnNodesChange<MyNode> = useCallback(
    (changes) => setNodes((nds) => applyNodeChanges(changes, nds)),
    [],
  );
  const [edges, setEdges, onEdgesChange] = useEdgesState<Edge>(initEdges);
  const onConnect: OnConnect = useCallback(
    (connection) => setEdges((eds) => addEdge({ ...connection, animated: true }, eds)),
    [setEdges],
  );

  return (
    <WasmFlow
      nodes={nodes}
      edges={edges}
      onNodesChange={onNodesChange}
      onEdgesChange={onEdgesChange}
      onConnect={onConnect}
      nodeTypes={nodeTypes}
      minZoom={0.2}
      colorMode={colorMode}
      fitView
    >
      <Controls />
      <Background />
      <NodeUpdater />
    </WasmFlow>
  );
}

export default function MovingHandlesExample({ colorMode }: { colorMode: 'light' | 'dark' }) {
  return (
    <WasmFlowProvider>
      <MovingHandlesFlow colorMode={colorMode} />
    </WasmFlowProvider>
  );
}
