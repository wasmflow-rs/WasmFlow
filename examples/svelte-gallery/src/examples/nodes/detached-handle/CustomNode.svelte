<script lang="ts">
  import { Handle, Position, type NodeProps } from '@wasmflow-rs/svelte';

  let { data }: NodeProps = $props();
</script>

<div class="custom-node-card" style="border-radius: 18px; min-width: 120px; text-align: center;">
  <div>{String(data.label ?? 'Node')}</div>
  <Handle type="target" position={Position.Left} />
  <Handle type="source" position={Position.Right}>
    <span
      style="position: absolute; top: 50%; left: 16px; transform: translateY(-50%); width: 26px; height: 26px; border-radius: 50%; background: var(--accent); color: #fff; display: flex; align-items: center; justify-content: center; font-size: 12px; pointer-events: none;"
    >
      →
    </span>
  </Handle>
</div>
