<script lang="ts">
  import { Handle, Position, type NodeProps } from '@wasmflow-rs/svelte';

  let { id, positionAbsoluteX = 0, positionAbsoluteY = 0, zIndex = 0 }: NodeProps = $props();
</script>

<Handle type="target" position={Position.Top} />
<div style="font-weight: 600;">{id}</div>
<div style="font-size: 11px; opacity: 0.75;">
  x:{Math.round(positionAbsoluteX)} y:{Math.round(positionAbsoluteY)} z:{zIndex}
</div>
<Handle type="source" position={Position.Bottom} />
