import { memo } from 'react';
import {
  Handle,
  NodeResizeControl,
  Position,
  ResizeControlVariant,
  type NodeProps,
} from '@wasmflow-rs/react';

import type { ResizerNode } from './DefaultResizer';

function BottomRightResizerNode({ data }: NodeProps<ResizerNode>) {
  return (
    <>
      <NodeResizeControl
        variant={ResizeControlVariant.Handle}
        position="bottom-right"
        resizeDirection="horizontal"
        minWidth={100}
        maxWidth={500}
        color="orange"
        autoScale={false}
      />
      <Handle type="target" position={Position.Left} />
      <div>{data.label}</div>
      <Handle type="source" position={Position.Right} />
    </>
  );
}

export default memo(BottomRightResizerNode);
