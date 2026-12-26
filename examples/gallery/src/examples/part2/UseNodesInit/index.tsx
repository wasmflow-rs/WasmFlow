import { useCallback, useEffect } from 'react';
import {
  Background,
  MiniMap,
  Panel,
  WasmFlow,
  WasmFlowProvider,
  addEdge,
  useEdgesState,
  useNodesInitialized,
  useNodesState,
  useReactFlow,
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
  {
    id: '4',
    data: { label: 'Node 4' },
    position: { x: 400, y: 200 },
    className: 'light',
    hidden: true,
  },
];

const initialEdges: Edge[] = [
  { id: 'e1-2', source: '1', target: '2', animated: true },
  { id: 'e1-3', source: '1', target: '3' },
];

function UseNodesInitFlow({ colorMode }: { colorMode: 'light' | 'dark' }) {
  const { addNodes } = useReactFlow();
  const [nodes, , onNodesChange] = useNodesState(initialNodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState(initialEdges);

  const onConnect: OnConnect = useCallback(
    (params) => setEdges((eds) => addEdge(params, eds) as Edge[]),
    [setEdges],
  );
  const initialized = useNodesInitialized();
  const initializedWithHidden = useNodesInitialized({ includeHiddenNodes: true });

  useEffect(() => {
    console.log('initialized', initialized);
  }, [initialized]);

  const addNode = () =>
    addNodes({
      id: `${Math.random()}`,
      data: { label: 'new node' },
      position: { x: Math.random() * 400, y: Math.random() * 400 },
    });

  return (
    <WasmFlow
      nodes={nodes}
      edges={edges}
      onNodesChange={onNodesChange}
      onEdgesChange={onEdgesChange}
      onConnect={onConnect}
      colorMode={colorMode}
      fitView
      maxZoom={Infinity}
    >
      <Background />
      <MiniMap />
      <Panel position="top-left">
        <div className="hud-panel">
          <div>useNodesInitialized(): {String(initialized)}</div>
          <div>includeHiddenNodes: {String(initializedWithHidden)}</div>
          <div className="hud-row">
            <button type="button" className="btn" onClick={addNode}>
              add node
            </button>
          </div>
        </div>
      </Panel>
    </WasmFlow>
  );
}

export function UseNodesInitExample({ colorMode }: { colorMode: 'light' | 'dark' }) {
  return (
    <WasmFlowProvider>
      <UseNodesInitFlow colorMode={colorMode} />
    </WasmFlowProvider>
  );
}
