import { memo } from 'react';
import { Handle, NodeResizeControl, Position, type NodeProps } from '@wasmflow-rs/react';

import type { ResizerNode } from './DefaultResizer';
import ResizeIcon from './ResizeIcon';

const controlStyle = {
  background: 'transparent',
  border: 'none',
};

function CustomResizerNode({ data }: NodeProps<ResizerNode>) {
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
        style={controlStyle}
      >
        <ResizeIcon />
      </NodeResizeControl>

      <Handle type="target" position={Position.Left} />
      <div>{data.label}</div>
      <Handle type="source" position={Position.Right} />
    </>
  );
}

export default memo(CustomResizerNode);
