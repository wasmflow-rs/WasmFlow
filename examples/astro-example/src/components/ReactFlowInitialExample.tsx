import { memo, useCallback, useEffect, useState } from 'react';
import {
  initWasm,
  WasmFlow,
  Handle,
  addEdge,
  useEdgesState,
  useNodesState,
  Background,
  Controls,
  Position,
  type Connection,
  type Edge,
  type Node,
} from '@wasmflow-rs/react';
import '@wasmflow-rs/react/style.css';

const CustomNode = memo(() => {
  const [text, setText] = useState('this is a pretty long text');

  return (
    <>
      <Handle type="target" position={Position.Top} />
      <div style={{ background: '#eee', padding: 10 }}>
        <div>
          <input value={text} onChange={(e) => setText(e.target.value)} />
          <div>text: {text}</div>
        </div>
      </div>
      <Handle type="source" position={Position.Bottom} />
    </>
  );
});

const initialNodes: Node[] = [
  {
    id: '1',
    data: {},
    position: { x: 0, y: 0 },
    initialWidth: 200,
    initialHeight: 50,
    type: 'custom',
  },
  {
    id: '2',
    data: {},
    position: { x: 0, y: 200 },
    width: 200,
    initialHeight: 50,
    type: 'custom',
  },
];

const initialEdges: Edge[] = [{ id: 'e1-2', source: '1', target: '2' }];

const nodeTypes = {
  custom: CustomNode,
};

function ReactFlowInitialExample() {
  const [ready, setReady] = useState(false);
  const [nodes, , onNodesChange] = useNodesState(initialNodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState(initialEdges);
  const onConnect = useCallback(
    (params: Connection | Edge) => setEdges((eds) => addEdge(params, eds)),
    [setEdges],
  );

  useEffect(() => {
    let cancelled = false;
    void initWasm()
      .then(() => {
        if (!cancelled) {
          setReady(true);
        }
      })
      .catch((err) => {
        console.error('Failed to initialize WasmFlow WASM:', err);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div style={{ width: 700, height: 400 }}>
      {ready ? (
        <WasmFlow
          nodes={nodes}
          onNodesChange={onNodesChange}
          edges={edges}
          onEdgesChange={onEdgesChange}
          onConnect={onConnect}
          nodeTypes={nodeTypes}
          fitView
          width={700}
          height={400}
          debug
        >
          <Background />
          <Controls />
        </WasmFlow>
      ) : null}
    </div>
  );
}

export default ReactFlowInitialExample;
