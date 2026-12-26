<script lang="ts">
  import {
    Handle,
    NodeResizer,
    Position,
    ViewportPortal,
    type NodeProps,
  } from '@wasmflow-rs/svelte';
  import type { ResizeNode } from './types';

  let { data }: NodeProps<ResizeNode> = $props();
</script>

<NodeResizer minWidth={100} minHeight={30} isVisible />
<Handle type="target" position={Position.Left} />
<div style="padding: 10px;">{data.label}</div>
{#if data.extent}
  <ViewportPortal target="back">
    <div
      style={`transform: translate(${data.extent[0][0]}px, ${data.extent[0][1]}px); position: absolute; width: ${data.extent[1][0] - data.extent[0][0]}px; height: ${data.extent[1][1] - data.extent[0][1]}px; background-color: rgba(255, 0, 0, 0.2); border: 1px dashed #ef4444;`}
    ></div>
  </ViewportPortal>
{/if}
