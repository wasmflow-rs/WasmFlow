<script lang="ts">
  import { Handle, NodeToolbar, Position, type NodeProps } from '@wasmflow-rs/svelte';
  import type { ToolbarNode } from './types';

  let { data }: NodeProps<ToolbarNode> = $props();
</script>

<NodeToolbar
  isVisible={data.toolbarVisible}
  position={data.toolbarPosition}
  align={data.toolbarAlign}
>
  <div class="toolbar-pill">
    <button type="button" class="btn" style="padding: 2px 6px; font-size: 11px;">delete</button>
    <button type="button" class="btn" style="padding: 2px 6px; font-size: 11px;">copy</button>
    <button type="button" class="btn" style="padding: 2px 6px; font-size: 11px;">expand</button>
  </div>
</NodeToolbar>
<div class="custom-node-card" style="width: 180px; height: 50px; display: flex; align-items: center; justify-content: center;">
  <div>{data.label}</div>
  <Handle type="target" position={Position.Left} />
  <Handle type="source" position={Position.Right} />
</div>
