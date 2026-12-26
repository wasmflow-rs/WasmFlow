import { useState, useCallback, type MouseEvent } from 'react';
import {
  WasmFlow,
  addEdge,
  MarkerType,
  useNodesState,
  useEdgesState,
  Controls,
  MiniMap,
  Background,
  Panel,
  useUpdateNodeInternals,
  WasmFlowProvider,
  useWasmFlow,
  type ColorMode,
  type Connection,
  type Edge,
  type Node,
  type NodeTypes,
  type OnNodeDrag,
  type WasmFlowInstance,
} from '@wasmflow-rs/react';

import DebugNode from './DebugNode';

const onNodeDrag: OnNodeDrag = (_, node, nodes) => console.log('drag', node, nodes);
const onNodeDragStop: OnNodeDrag = (_, node, nodes) => console.log('drag stop', node, nodes);
const onNodeClick = (_: MouseEvent, node: Node) => console.log('click', node);
const onEdgeClick = (_: MouseEvent, edge: Edge) => console.log('click', edge);

const orderedInitialNodes: Node[] = [
  {
    id: '1',
    type: 'input',
    data: { label: 'Node 1' },
    position: { x: -200, y: -500 },
    className: 'light',
    origin: [0.5, 0.5],
  },
  {
    id: '4',
    data: { label: 'Node 4' },
    position: { x: 100, y: 200 },
    className: 'light',
    origin: [0, 0],
    style: {
      backgroundColor: 'rgba(255,50, 50, 0.5)',
      width: 500,
      height: 300,
    },
  },
  {
    id: '4a',
    data: { label: 'Node 4a' },
    position: { x: -15, y: -15 },
    className: 'light',
    parentId: '4',
    origin: [0, 0],
    extent: [
      [0, 0],
      [300, 100],
    ],
  },
  {
    id: '4b',
    data: { label: 'Node 4b' },
    position: { x: 100, y: 60 },
    className: 'light',
    style: {
      backgroundColor: 'rgba(50, 50, 255, 0.5)',
      height: 200,
      width: 300,
    },
    parentId: '4',
  },
  {
    id: '4b1',
    data: { label: 'Node 4b1' },
    position: { x: 40, y: 20 },
    className: 'light',
    parentId: '4b',
    origin: [0.5, 0.5],
  },
  {
    id: '4b2',
    data: { label: 'Node 4b2' },
    position: { x: 20, y: 100 },
    className: 'light',
    parentId: '4b',
  },
  {
    id: '5',
    data: { label: 'Node 5' },
    position: { x: 650, y: 250 },
    className: 'light',
    style: { width: 100, height: 100 },
  },
  {
    id: '5a',
    data: { label: 'Node 5a' },
    position: { x: -100, y: -100 },
    className: 'light',
    parentId: '5',
    extent: 'parent',
  },
  {
    id: '5b',
    data: { label: 'Node 5b' },
    position: { x: 200, y: 200 },
    className: 'light',
    parentId: '5',
    expandParent: true,
  },
  {
    id: '2',
    data: { label: 'Node 2' },
    position: { x: 100, y: 100 },
    className: 'light',
  },
  {
    id: '3',
    data: { label: 'Node 3' },
    position: { x: 400, y: 100 },
    className: 'light',
  },
];

const initialNodes: Node[] = [...orderedInitialNodes].reverse();

const initialEdges: Edge[] = [
  {
    id: 'e1-2',
    source: '1',
    target: '2',
    markerEnd: {
      type: MarkerType.Arrow,
      strokeWidth: 2,
      width: 15,
      height: 15,
      color: '#f00',
    },
  },
  { id: 'e1-3', source: '1', target: '3' },
  { id: 'e3-4', source: '3', target: '4' },
  { id: 'e3-4b', source: '3', target: '4b' },
  { id: 'e4a-4b1', source: '4a', target: '4b1' },
  { id: 'e4a-4b2', source: '4a', target: '4b2' },
  { id: 'e4b1-4b2', source: '4b1', target: '4b2' },
];

const nodeTypes: NodeTypes = {
  default: DebugNode,
};

const Subflow = ({ colorMode }: { colorMode: ColorMode }) => {
  const [rfInstance, setRfInstance] = useState<WasmFlowInstance | null>(null);
  const updateNodeInternals = useUpdateNodeInternals();
  const [nodes, setNodes, onNodesChange] = useNodesState<Node>(initialNodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState<Edge>(initialEdges);
  const { changeParent } = useWasmFlow();

  const onConnect = useCallback(
    (connection: Connection) => setEdges((eds) => addEdge(connection, eds)),
    [setEdges],
  );
  const onInit = useCallback((instance: WasmFlowInstance) => setRfInstance(instance), []);

  const updatePos = () => {
    setNodes((nds) =>
      nds.map((n) => {
        if (!n.parentId) {
          return {
            ...n,
            position: {
              x: Math.random() * 400,
              y: Math.random() * 400,
            },
          };
        }

        return n;
      }),
    );
  };

  const logToObject = () => console.log(rfInstance?.toObject());
  const resetTransform = () => void rfInstance?.setViewport({ x: 0, y: 0, zoom: 1 });

  const toggleClassnames = () => {
    setNodes((nds) =>
      nds.map((n) => ({
        ...n,
        className: n.className === 'light' ? 'dark' : 'light',
      })),
    );
  };

  const toggleChildNodes = () => {
    setNodes((nds) =>
      nds.map((n) => ({
        ...n,
        hidden: !!n.parentId && !n.hidden,
      })),
    );
  };

  return (
    <WasmFlow
      nodes={nodes}
      edges={edges}
      onInit={onInit}
      onNodesChange={onNodesChange}
      onEdgesChange={onEdgesChange}
      onNodeClick={onNodeClick}
      onEdgeClick={onEdgeClick}
      onConnect={onConnect}
      onNodeDrag={onNodeDrag}
      onNodeDragStop={onNodeDragStop}
      onlyRenderVisibleElements={false}
      nodeTypes={nodeTypes}
      colorMode={colorMode}
      fitView
      nodeOrigin={[0, 0]}
    >
      <MiniMap />
      <Controls />
      <Background />

      <Panel position="top-right" style={{ display: 'flex', flexWrap: 'wrap', gap: 6, maxWidth: 460, justifyContent: 'flex-end' }}>
        <button type="button" onClick={resetTransform}>reset transform</button>
        <button type="button" onClick={updatePos}>change pos</button>
        <button type="button" onClick={toggleClassnames}>toggle classnames</button>
        <button type="button" onClick={toggleChildNodes}>toggleChildNodes</button>
        <button type="button" onClick={logToObject}>toObject</button>
        <button type="button" onClick={() => setNodes(initialNodes)}>setNodes</button>
        <button type="button" onClick={() => updateNodeInternals(nodes.map((node) => node.id))}>
          updateNodeInternals
        </button>
        <button type="button" onClick={() => changeParent('4b1', '5')}>changeParent</button>
      </Panel>
    </WasmFlow>
  );
};

export default function SubflowExample({ colorMode }: { colorMode: ColorMode }) {
  return (
    <WasmFlowProvider>
      <Subflow colorMode={colorMode} />
    </WasmFlowProvider>
  );
}
