import { memo } from 'react';
import {
  Handle,
  NodeResizer,
  Position,
  useKeyPress,
  type Node,
  type NodeProps,
  type OnResize,
  type OnResizeEnd,
  type OnResizeStart,
  type ShouldResize,
} from '@wasmflow-rs/react';

export type ResizerNodeData = {
  label: string;
  minWidth?: number;
  maxWidth?: number;
  minHeight?: number;
  maxHeight?: number;
  isVisible?: boolean;
  shouldResize?: ShouldResize;
  onResizeStart?: OnResizeStart;
  onResize?: OnResize;
  onResizeEnd?: OnResizeEnd;
  keepAspectRatio?: boolean;
};

export type ResizerNode = Node<ResizerNodeData>;

function DefaultResizerNode({ data, selected }: NodeProps<ResizerNode>) {
  const keepAspectRatio = useKeyPress('k');

  return (
    <>
      <NodeResizer
        minWidth={data.minWidth}
        maxWidth={data.maxWidth}
        minHeight={data.minHeight}
        maxHeight={data.maxHeight}
        isVisible={data.isVisible ?? Boolean(selected)}
        shouldResize={data.shouldResize}
        onResizeStart={data.onResizeStart}
        onResize={data.onResize}
        onResizeEnd={data.onResizeEnd}
        keepAspectRatio={keepAspectRatio || data.keepAspectRatio}
      />
      <Handle type="target" position={Position.Left} />
      <div>{data.label}</div>
      <Handle type="source" position={Position.Right} />
    </>
  );
}

export default memo(DefaultResizerNode);
