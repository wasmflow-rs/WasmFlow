import { useCallback, useEffect } from 'react';
import {
  Background,
  MiniMap,
  Panel,
  WasmFlow,
  WasmFlowProvider,
  addEdge,
  useConnection,
  useEdgesState,
  useNodesState,
  type Edge,
  type Node,
  type OnConnect,
} from '@wasmflow-rs/react';

const initialNodes: Node[] = [
  {
    id: '1',
    type: 'input',
    data: { label: 'Node 1' },
    position: { x: 250, y: 5 },
    className: 'light',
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

const initialEdges: Edge[] = [
  { id: 'e1-2', source: '1', target: '2' },
  { id: 'e1-3', source: '1', target: '3' },
];

function UseConnectionFlow({ colorMode }: { colorMode: 'light' | 'dark' }) {
  const [nodes, , onNodesChange] = useNodesState(initialNodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState(initialEdges);

  const onConnect: OnConnect = useCallback(
    (params) => setEdges((eds) => addEdge(params, eds) as Edge[]),
    [setEdges],
  );
  const connection = useConnection();

  useEffect(() => {
    if (connection.inProgress) {
      console.log('connection', connection);
    }
  }, [connection]);

  return (
    <WasmFlow
      nodes={nodes}
      edges={edges}
      onNodesChange={onNodesChange}
      onEdgesChange={onEdgesChange}
      onConnect={onConnect}
      colorMode={colorMode}
      fitView
    >
      <Background />
      <MiniMap />
      <Panel position="top-left">
        <div className="hud-panel">
          <strong>useConnection()</strong>
          <div>inProgress: {String(connection.inProgress)}</div>
          {connection.inProgress ? (
            <>
              <div>from: {connection.fromNode.id}</div>
              <div>to: {connection.toNode?.id ?? '—'}</div>
              <div>isValid: {String(connection.isValid)}</div>
            </>
          ) : (
            <div style={{ color: 'var(--text-muted)' }}>Drag from a handle to inspect state</div>
          )}
        </div>
      </Panel>
    </WasmFlow>
  );
}

export function UseConnectionExample({ colorMode }: { colorMode: 'light' | 'dark' }) {
  return (
    <WasmFlowProvider>
      <UseConnectionFlow colorMode={colorMode} />
    </WasmFlowProvider>
  );
}
