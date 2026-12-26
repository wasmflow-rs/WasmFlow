<script lang="ts">
  import { Handle, NodeResizeControl, Position, type NodeProps } from '@wasmflow-rs/svelte';
  import type { ResizeNode } from './types';
  import { resizerStore } from './store.svelte';

  let { data }: NodeProps<ResizeNode> = $props();
</script>

<NodeResizeControl
  minWidth={data.minWidth}
  maxWidth={data.maxWidth}
  minHeight={data.minHeight}
  maxHeight={data.maxHeight}
  shouldResize={data.shouldResize}
  onResizeStart={data.onResizeStart}
  onResize={data.onResize}
  onResizeEnd={data.onResizeEnd}
  keepAspectRatio={resizerStore.keepAspectRatio || Boolean(data.keepAspectRatio)}
  color="#ef4444"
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
  keepAspectRatio={Boolean(data.keepAspectRatio)}
  color="#ef4444"
  position={Position.Right}
/>
<Handle type="target" position={Position.Top} />
<div style="padding: 8px;">{data.label}</div>
<Handle type="source" position={Position.Bottom} />
