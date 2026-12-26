<script lang="ts">
  import { Handle, Position, useNodeConnections, type NodeProps } from '@wasmflow-rs/svelte';

  let { id }: NodeProps = $props();

  const connections = useNodeConnections(() => ({
    id,
    handleType: 'target',
  }));
</script>

<div class="custom-node-card" style="background: #1f2937; color: #f9fafb; border-color: #374151; min-width: 110px;">
  <Handle type="target" position={Position.Left} />
  <div style="font-weight: 600;">node {id}</div>
  <div style="font-size: 10px; opacity: 0.75;">in: {connections.current.length}</div>
  <Handle type="source" position={Position.Right} />
</div>
