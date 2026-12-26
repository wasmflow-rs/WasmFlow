<script lang="ts">
  import { Handle, NodeResizer, Position, type NodeProps } from '@wasmflow-rs/svelte';
  import type { ResizeNode } from './types';
  import { resizerStore } from './store.svelte';

  let { data, selected }: NodeProps<ResizeNode> = $props();
</script>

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
  keepAspectRatio={resizerStore.keepAspectRatio || Boolean(data.keepAspectRatio)}
/>
<Handle type="target" position={Position.Left} />
<div style="padding: 8px;">{data.label}</div>
<Handle type="source" position={Position.Right} />
