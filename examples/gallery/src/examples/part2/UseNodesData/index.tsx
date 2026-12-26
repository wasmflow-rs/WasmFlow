import { useCallback } from 'react';
import {
  Background,
  Controls,
  WasmFlow,
  WasmFlowProvider,
  addEdge,
  useEdgesState,
  useNodesState,
  type Connection,
  type Edge,
  type Node,
} from '@wasmflow-rs/react';

import TextNode from './TextNode';
import ResultNode from './ResultNode';
import UppercaseNode from './UppercaseNode';

export type TextNodeType = Node<{ text: string }, 'text'>;
export type ResultNodeType = Node<Record<string, never>, 'result'>;
export type UppercaseNodeType = Node<{ text: string }, 'uppercase'>;
export type MyNode = TextNodeType | ResultNodeType | UppercaseNodeType;

export function isTextNode(
  node: { id: string; type?: string; data: Record<string, unknown> } | null,
): node is { id: string; type: 'text' | 'uppercase'; data: { text: string } } {
  return Boolean(node && (node.type === 'text' || node.type === 'uppercase'));
}

const nodeTypes = {
  text: TextNode,
  result: ResultNode,
  uppercase: UppercaseNode,
};

const initNodes: MyNode[] = [
  { id: '1', type: 'text', data: { text: 'hello' }, position: { x: -100, y: -50 } },
  { id: '1a', type: 'uppercase', data: { text: '' }, position: { x: 100, y: 0 } },
  { id: '1b', type: 'uppercase', data: { text: '' }, position: { x: 100, y: -100 } },
  { id: '2', type: 'text', data: { text: 'world' }, position: { x: 0, y: 100 } },
  { id: '3a', type: 'result', data: {}, position: { x: 300, y: -75 } },
  { id: '3b', type: 'result', data: {}, position: { x: 300, y: 50 } },
];

const initEdges: Edge[] = [
  { id: 'e1-1a', source: '1', target: '1a' },
  { id: 'e1a-3a', source: '1b', target: '3a' },
  { id: 'e1-1b', source: '1', target: '1b' },
  { id: 'e1a-3b', source: '1a', target: '3b' },
  { id: 'e2-3b', source: '2', target: '3b' },
];

function UseNodesDataFlow({ colorMode }: { colorMode: 'light' | 'dark' }) {
  const [nodes, , onNodesChange] = useNodesState<MyNode>(initNodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState(initEdges);

  const onConnect = useCallback(
    (connection: Connection) => setEdges((eds) => addEdge(connection, eds) as Edge[]),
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
      colorMode={colorMode}
      fitView
    >
      <Controls />
      <Background />
    </WasmFlow>
  );
}

export function UseNodesDataExample({ colorMode }: { colorMode: 'light' | 'dark' }) {
  return (
    <WasmFlowProvider>
      <UseNodesDataFlow colorMode={colorMode} />
    </WasmFlowProvider>
  );
}
