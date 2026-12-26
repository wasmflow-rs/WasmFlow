import { useCallback } from 'react';
import {
  addEdge,
  Background,
  Controls,
  Panel,
  useEdgesState,
  useNodesState,
  useWasmFlow,
  WasmFlow,
  WasmFlowProvider,
  type Connection,
  type Edge,
  type Node,
} from '@wasmflow-rs/react';

import './style.css';

const initNodes: Node[] = [];

for (let i = 0; i < 100; i++) {
  initNodes.push({
    id: i.toString(),
    data: {
      label: `node ${i + 1}`,
    },
    position: { x: (i % 10) * 60, y: Math.floor(i / 10) * 60 },
  });
}

const initEdges: Edge[] = initNodes.reduce<Edge[]>((res, _node, index) => {
  if (index > 0) {
    res.push({
      id: `${index - 1}-${index}`,
      source: (index - 1).toString(),
      target: index.toString(),
    });
  }
  return res;
}, []);

function MultiSetNodesFlow({ colorMode }: { colorMode: 'light' | 'dark' }) {
  const { setNodes, updateNodeData, updateEdge } = useWasmFlow();
  const [nodes, , onNodesChange] = useNodesState<Node>(initNodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState<Edge>(initEdges);

  const onConnect = useCallback(
    (connection: Connection) => setEdges((eds) => addEdge(connection, eds)),
    [setEdges],
  );

  const multiSetNodes = () => {
    nodes.forEach((node) =>
      setNodes((nds) =>
        nds.map((n) => {
          if (n.id === node.id) {
            return { ...n, data: { label: 'node set' } };
          }
          return n;
        }),
      ),
    );
  };

  const multiUpdateNodes = () => {
    nodes.forEach((node) => updateNodeData(node.id, { label: 'node update' }));
  };

  const multiUpdateEdges = () => {
    edges.forEach((edge) => updateEdge(edge.id, { label: 'edge update' }));
  };

  return (
    <WasmFlow
      nodes={nodes}
      edges={edges}
      onNodesChange={onNodesChange}
      onEdgesChange={onEdgesChange}
      onConnect={onConnect}
      fitView
      colorMode={colorMode}
      className="wf-p2-multiset"
    >
      <Controls />
      <Background />
      <Panel>
        <button type="button" onClick={multiSetNodes}>
          set nodes
        </button>
        <button type="button" onClick={multiUpdateNodes}>
          update nodes
        </button>
        <button type="button" onClick={multiUpdateEdges}>
          update edges
        </button>
      </Panel>
    </WasmFlow>
  );
}

export default function MultiSetNodesExample({ colorMode }: { colorMode: 'light' | 'dark' }) {
  return (
    <WasmFlowProvider>
      <MultiSetNodesFlow colorMode={colorMode} />
    </WasmFlowProvider>
  );
}
