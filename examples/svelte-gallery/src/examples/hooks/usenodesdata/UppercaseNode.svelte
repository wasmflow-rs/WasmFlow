<script lang="ts">
  import {
    Handle,
    Position,
    useNodeConnections,
    useNodesData,
    useSvelteFlow,
    type NodeProps,
  } from '@wasmflow-rs/svelte';

  let { id, data }: NodeProps = $props();

  const { updateNodeData } = useSvelteFlow();
  const connections = useNodeConnections(() => ({ handleType: 'target' }));
  const nodesData = useNodesData(() => ({ nodeIds: connections.current[0]?.source }));

  $effect.pre(() => {
    const incoming = nodesData.current?.data?.text;
    const nextText = typeof incoming === 'string' ? incoming.toUpperCase() : '';
    if (data.text !== nextText) {
      updateNodeData(id, { text: nextText });
    }
  });
</script>

<div class="custom-node-card">
  <Handle type="target" position={Position.Left} isConnectable={connections.current.length === 0} />
  <div style="font-weight: 600;">uppercase transform</div>
  <div style="font-size: 11px; color: var(--text-muted);">{String(data.text ?? '')}</div>
  <Handle type="source" position={Position.Right} />
</div>
