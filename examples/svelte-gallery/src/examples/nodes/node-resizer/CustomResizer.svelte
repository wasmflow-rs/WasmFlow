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
  style="background: transparent; border: none;"
>
  <svg
    xmlns="http://www.w3.org/2000/svg"
    width="10"
    height="10"
    viewBox="0 0 24 24"
    stroke-width="2"
    stroke="currentColor"
    fill="none"
    stroke-linecap="round"
    stroke-linejoin="round"
    style="position: absolute; right: 2px; bottom: 2px;"
  >
    <path stroke="none" d="M0 0h24v24H0z" fill="none" />
    <polyline points="16 20 20 20 20 16" />
    <line x1="14" y1="14" x2="20" y2="20" />
    <polyline points="8 4 4 4 4 8" />
    <line x1="4" y1="4" x2="10" y2="10" />
  </svg>
</NodeResizeControl>
<Handle type="target" position={Position.Left} />
<div style="padding: 8px;">{data.label}</div>
<Handle type="source" position={Position.Right} />
