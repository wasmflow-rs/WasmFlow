import { useCallback } from 'react';
import {
  WasmFlow,
  useNodesState,
  useEdgesState,
  Position,
  addEdge,
  type ColorMode,
  type Connection,
  type Edge,
  type Node,
} from '@wasmflow-rs/react';

import './touch-device.css';

const initialNodes: Node[] = [
  {
    id: '1',
    data: { label: 'Node 1' },
    position: { x: 100, y: 100 },
    sourcePosition: Position.Right,
    targetPosition: Position.Left,
  },
  {
    id: '2',
    data: { label: 'Node 2' },
    position: { x: 300, y: 100 },
    sourcePosition: Position.Right,
    targetPosition: Position.Left,
  },
];

const initialEdges: Edge[] = [];

const TouchDeviceFlow = ({ colorMode }: { colorMode: ColorMode }) => {
  const [nodes, , onNodesChange] = useNodesState<Node>(initialNodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState<Edge>(initialEdges);
  const onConnect = useCallback(
    (connection: Connection) => setEdges((eds) => addEdge(connection, eds)),
    [setEdges],
  );
  const onConnectStart = useCallback(() => console.log('connect start'), []);
  const onConnectEnd = useCallback(() => console.log('connect end'), []);
  const onClickConnectStart = useCallback(() => console.log('click connect start'), []);
  const onClickConnectEnd = useCallback(() => console.log('click connect end'), []);

  return (
    <WasmFlow
      nodes={nodes}
      edges={edges}
      onConnect={onConnect}
      onNodesChange={onNodesChange}
      onEdgesChange={onEdgesChange}
      onConnectStart={onConnectStart}
      onConnectEnd={onConnectEnd}
      onClickConnectStart={onClickConnectStart}
      onClickConnectEnd={onClickConnectEnd}
      colorMode={colorMode}
      className="wf-p2-touch-device"
    />
  );
};

export default TouchDeviceFlow;
