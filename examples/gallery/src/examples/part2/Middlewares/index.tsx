import { useCallback } from 'react';
import {
  addEdge,
  Background,
  BackgroundVariant,
  Controls,
  MiniMap,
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
import { RestrictExtent } from './RestrictExtent';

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

const nodeA: Node = { id: 'a', data: { label: 'A' }, position: { x: 250, y: 5 } };
const nodeB: Node = { id: 'b', data: { label: 'B' }, position: { x: 100, y: 100 } };
const nodeC: Node = { id: 'c', data: { label: 'C' }, position: { x: 400, y: 100 } };

function SetNodesBatchingFlow({ colorMode }: { colorMode: 'light' | 'dark' }) {
  const { setNodes, updateNode } = useWasmFlow();
  const [nodes, , onNodesChange] = useNodesState<Node>(initialNodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState<Edge>(initialEdges);

  const onConnect = useCallback(
    (params: Connection | Edge) => setEdges((eds) => addEdge(params, eds)),
    [setEdges],
  );

  const triggerMultipleSetNodes = useCallback(() => {
    setNodes([nodeA]);
    setNodes((current) => [...current, nodeB]);
    setNodes((current) => [...current, nodeC]);
    setNodes((current) =>
      current.map((node) =>
        node.id === 'a' ? { ...node, position: { x: node.position.x + 2000, y: node.position.y + 20 } } : node,
      ),
    );
  }, [setNodes]);

  const triggerMultipleUpdateNodes = useCallback(() => {
    triggerMultipleSetNodes();
    updateNode('a', (a) => ({ position: { x: a.position.x + 20, y: a.position.y + 20 } }));
    updateNode('b', (b) => ({ position: { x: b.position.x + 20, y: b.position.y + 20 } }));
    updateNode('c', (c) => ({ position: { x: c.position.x + 20, y: c.position.y + 20 } }));
    updateNode('a', (a) => ({ data: { ...a.data, label: `A ${Date.now()}` } }));
    updateNode('b', (b) => ({ data: { ...b.data, label: `B ${Date.now()}` } }));
    updateNode('c', (c) => ({ data: { ...c.data, label: `C ${Date.now()}` } }));
  }, [triggerMultipleSetNodes, updateNode]);

  return (
    <WasmFlow
      nodes={nodes}
      edges={edges}
      onNodesChange={onNodesChange}
      onEdgesChange={onEdgesChange}
      onConnect={onConnect}
      minZoom={0.2}
      maxZoom={4}
      colorMode={colorMode}
      fitView
    >
      <Panel position="top-left">
        <RestrictExtent minX={0} maxX={500} label="Restrict X" />
        <RestrictExtent minY={-100} maxY={500} label="Restrict Y" />
      </Panel>
      <Background variant={BackgroundVariant.Dots} />
      <MiniMap />
      <Controls />
      <Panel position="top-right">
        <button type="button" onClick={triggerMultipleSetNodes}>
          queue multiple setNodes calls
        </button>
        <button type="button" onClick={triggerMultipleUpdateNodes}>
          queue multiple updateNode calls
        </button>
      </Panel>
    </WasmFlow>
  );
}

export default function MiddlewaresExample({ colorMode }: { colorMode: 'light' | 'dark' }) {
  return (
    <WasmFlowProvider>
      <SetNodesBatchingFlow colorMode={colorMode} />
    </WasmFlowProvider>
  );
}
