import { memo, useCallback, useEffect, useState, type CSSProperties, type FC } from 'react';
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
  type NodeProps,
} from '@wasmflow-rs/react';
import '@wasmflow-rs/react/style.css';

type CustomNodeData = { label: string };
type AppNode = Node<CustomNodeData>;

const sourceHandleStyleA: CSSProperties = { left: 50 };
const sourceHandleStyleB: CSSProperties = {
  right: 50,
  left: 'auto',
};

const CustomNode: FC<NodeProps<AppNode>> = memo(({ data, positionAbsoluteX, positionAbsoluteY }) => {
  return (
    <>
      <Handle type="target" position={Position.Top} />
      <div>
        <div>
          Label: <strong>{data.label}</strong>
        </div>
        <div>
          Position:{' '}
          <strong>
            {positionAbsoluteX.toFixed(2)},{positionAbsoluteY.toFixed(2)}
          </strong>
        </div>
      </div>

      <Handle type="source" position={Position.Bottom} id="a" style={sourceHandleStyleA} />
      <Handle type="source" position={Position.Bottom} id="b" style={sourceHandleStyleB} />
    </>
  );
});

const nodeSize = {
  width: 100,
  height: 40,
};

const initialNodes: AppNode[] = [
  {
    id: '1',
    type: 'input',
    data: { label: 'Node 1' },
    position: { x: 250, y: 5 },
    ...nodeSize,
    handles: [
      {
        type: 'source',
        position: Position.Bottom,
        x: nodeSize.width * 0.5,
        y: nodeSize.height,
      },
    ],
  },
  {
    id: '2',
    data: { label: 'Node 2' },
    position: { x: 100, y: 100 },
    ...nodeSize,
    handles: [
      {
        type: 'source',
        position: Position.Bottom,
        x: nodeSize.width * 0.5,
        y: nodeSize.height,
      },
      {
        type: 'target',
        position: Position.Top,
        x: nodeSize.width * 0.5,
        y: 0,
      },
    ],
  },
  {
    id: '3',
    data: { label: 'Node 3' },
    position: { x: 900, y: 100 },
    ...nodeSize,
    handles: [
      {
        type: 'source',
        position: Position.Bottom,
        x: nodeSize.width * 0.5,
        y: nodeSize.height,
      },
      {
        type: 'target',
        position: Position.Top,
        x: nodeSize.width * 0.5,
        y: 0,
      },
    ],
  },
  {
    id: '4',
    data: { label: 'Node 4' },
    position: { x: 400, y: 200 },
    width: 200,
    height: 50,
    type: 'custom',
  },
];

const initialEdges: Edge[] = [
  { id: 'e1-2', source: '1', target: '2', animated: true },
  { id: 'e1-3', source: '1', target: '3', animated: true },
];

const nodeTypes = {
  custom: CustomNode,
};

function ReactFlowExample() {
  const [ready, setReady] = useState(false);
  const [nodes, , onNodesChange] = useNodesState<AppNode>(initialNodes);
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
          width={700}
          height={400}
          onlyRenderVisibleElements
        >
          <Background />
          <Controls />
        </WasmFlow>
      ) : null}
    </div>
  );
}

export default ReactFlowExample;
