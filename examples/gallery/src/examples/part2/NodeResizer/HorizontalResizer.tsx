import { memo } from 'react';
import { Handle, NodeResizeControl, Position, type NodeProps } from '@wasmflow-rs/react';

import type { ResizerNode } from './DefaultResizer';

function HorizontalResizerNode({ data }: NodeProps<ResizerNode>) {
  return (
    <>
      <NodeResizeControl
        minWidth={data.minWidth}
        maxWidth={data.maxWidth}
        minHeight={data.minHeight}
        maxHeight={data.maxHeight}
        shouldResize={data.shouldResize}
        onResizeStart={data.onResizeStart}
        onResize={data.onResize}
        onResizeEnd={data.onResizeEnd}
        keepAspectRatio={data.keepAspectRatio}
        color="red"
        position={Position.Left}
      />
      <NodeResizeControl
        minWidth={data.minWidth}
        maxWidth={data.maxWidth}
        minHeight={data.minHeight}
        maxHeight={data.maxHeight}
        shouldResize={data.shouldResize}
        onResizeStart={data.onResizeStart}
        onResize={data.onResize}
        onResizeEnd={data.onResizeEnd}
        keepAspectRatio={data.keepAspectRatio}
        color="red"
        position={Position.Right}
      />
      <Handle type="target" position={Position.Top} />
      <div style={{ padding: 10 }}>{data.label}</div>
      <Handle type="source" position={Position.Bottom} />
    </>
  );
}

export default memo(HorizontalResizerNode);
