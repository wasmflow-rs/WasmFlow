<script lang="ts">
  import { Handle, Position, type NodeProps } from '@wasmflow-rs/svelte';
  import { customNodeBg } from './state.svelte';

  let { data }: NodeProps = $props();
</script>

<div class="custom-node-card" style="border-radius: 14px;">
  <Handle type="target" position={Position.Left} />
  <div style="margin-bottom: 6px;">
    {String(data.label ?? 'Color Picker')}: <strong>{customNodeBg.color}</strong>
  </div>
  <input
    class="nodrag nokey"
    type="color"
    aria-label="Background color"
    value={customNodeBg.color}
    oninput={(event) => {
      customNodeBg.color = event.currentTarget.value;
    }}
  />
  <Handle type="source" position={Position.Right} id="a" style="top: 28%;" />
  <Handle type="source" position={Position.Right} id="b" style="top: 72%;" />
</div>
