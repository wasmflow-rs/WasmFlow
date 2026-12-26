<script lang="ts">
  import { Handle, Position, useSvelteFlow, type NodeProps } from '@wasmflow-rs/svelte';

  let { id, data }: NodeProps = $props();

  const { updateNodeData } = useSvelteFlow();
</script>

<div class="custom-node-card">
  <div style="font-size: 11px; color: var(--text-muted); margin-bottom: 4px;">text node {id}</div>
  <input
    class="hud-input nodrag nokey"
    style="width: 100%;"
    value={String(data.text ?? '')}
    oninput={(event) => updateNodeData(id, { text: event.currentTarget.value })}
  />
  <Handle type="source" position={Position.Right} />
</div>
