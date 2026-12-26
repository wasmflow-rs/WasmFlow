import { memo } from 'react';
import { Handle, NodeToolbar, Position, type Align, type Node, type NodeProps } from '@wasmflow-rs/react';

export type ToolbarNode = Node<{
  label: string;
  toolbarPosition?: Position;
  toolbarAlign?: Align;
  toolbarVisible?: boolean;
}>;

function CustomNode({ data }: NodeProps<ToolbarNode>) {
  return (
    <>
      <NodeToolbar isVisible={data.toolbarVisible} position={data.toolbarPosition} align={data.toolbarAlign}>
        <button type="button">delete</button>
        <button type="button">copy</button>
        <button type="button">expand</button>
      </NodeToolbar>
      <div>{data.label}</div>
      <Handle type="target" position={Position.Left} />
      <Handle type="source" position={Position.Right} />
    </>
  );
}

export default memo(CustomNode);
