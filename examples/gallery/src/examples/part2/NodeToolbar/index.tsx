import {
  Background,
  BackgroundVariant,
  Controls,
  MiniMap,
  Position,
  WasmFlow,
  WasmFlowProvider,
  type Align,
  type Edge,
  type Node,
  type NodeOrigin,
  type NodeTypes,
} from '@wasmflow-rs/react';

import CustomNode from './CustomNode';
import SelectedNodesToolbar from './SelectedNodesToolbar';

const nodeTypes: NodeTypes = {
  custom: CustomNode,
};

const positions: Position[] = [Position.Top, Position.Right, Position.Bottom, Position.Left];
const alignments: Align[] = ['start', 'center', 'end'];

const initialNodes: Node[] = [
  {
    id: '4',
    type: 'custom',
    data: { label: 'toolbar top', toolbarPosition: Position.Top },
    position: { x: 0, y: -200 },
    className: 'wasm-flow__node-default',
  },
];

positions.forEach((position, posIndex) => {
  alignments.forEach((align, alignIndex) => {
    const id = `node-${align}-${position}`;
    initialNodes.push({
      id,
      type: 'custom',
      data: {
        label: `toolbar ${position} ${align}`,
        toolbarPosition: position,
        toolbarAlign: align,
        toolbarVisible: true,
      },
      className: 'wasm-flow__node-default',
      position: { x: posIndex * 300, y: alignIndex * 100 },
    });
  });
});

const initialEdges: Edge[] = [];
const defaultEdgeOptions = { zIndex: 0 };
const nodeOrigin: NodeOrigin = [0.5, 0.5];

export default function NodeToolbarExample({ colorMode }: { colorMode: 'light' | 'dark' }) {
  return (
    <WasmFlowProvider>
      <WasmFlow
        defaultNodes={initialNodes}
        defaultEdges={initialEdges}
        minZoom={0.2}
        maxZoom={4}
        fitView
        colorMode={colorMode}
        defaultEdgeOptions={defaultEdgeOptions}
        nodeTypes={nodeTypes}
        nodeOrigin={nodeOrigin}
      >
        <Background variant={BackgroundVariant.Dots} />
        <MiniMap />
        <Controls />
        <SelectedNodesToolbar />
      </WasmFlow>
    </WasmFlowProvider>
  );
}
