<script lang="ts">
  import {
    Handle,
    Position,
    useNodeConnections,
    useNodesData,
  } from '@wasmflow-rs/svelte';
  import { isTextNode } from './types';

  const connections = useNodeConnections(() => ({ handleType: 'target' }));
  const nodesData = useNodesData(() => ({
    nodeIds: connections.current.map((connection) => connection.source),
  }));

  const textNodes = $derived(
    nodesData.current.filter((entry) => isTextNode(entry)),
  );
</script>

<div class="custom-node-card">
  <Handle type="target" position={Position.Left} />
  <div style="font-weight: 600; margin-bottom: 4px;">incoming texts:</div>
  {#if textNodes.length === 0}
    <div style="font-size: 11px; color: var(--text-muted);">none</div>
  {:else}
    {#each textNodes as item (item.id)}
      <div style="font-family: ui-monospace, monospace; font-size: 12px;">
        {item.data.text}
      </div>
    {/each}
  {/if}
</div>
