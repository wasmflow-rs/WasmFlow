<script lang="ts">
  import {
    Handle,
    NodeResizeControl,
    Position,
    ResizeControlVariant,
    type NodeProps,
  } from '@wasmflow-rs/svelte';
  import type { ResizeNode } from './types';

  let { data }: NodeProps<ResizeNode> = $props();
</script>

<NodeResizeControl
  variant={ResizeControlVariant.Handle}
  position="bottom-right"
  resizeDirection="horizontal"
  minWidth={100}
  maxWidth={500}
  color="#f97316"
  autoScale={false}
/>
<Handle type="target" position={Position.Left} />
<div style="padding: 8px;">{data.label}</div>
<Handle type="source" position={Position.Right} />
