<script lang="ts">
  import { Handle, Position, useNodeConnections, type NodeProps } from '@wasmflow-rs/svelte';

  let { id }: NodeProps = $props();

  const targetConnections = useNodeConnections(() => ({
    id,
    handleType: 'target',
  }));
  const sourceAConnections = useNodeConnections(() => ({
    id,
    handleType: 'source',
    handleId: 'a',
  }));
  const sourceBConnections = useNodeConnections(() => ({
    id,
    handleType: 'source',
    handleId: 'b',
  }));
</script>

<div class="custom-node-card" style="background: #1f2937; color: #f9fafb; border-color: #374151; min-width: 120px; padding: 14px 12px;">
  <Handle type="target" position={Position.Left} />
  <div style="font-weight: 600;">node {id}</div>
  <div style="font-size: 10px; opacity: 0.75;">
    in:{targetConnections.current.length} a:{sourceAConnections.current.length} b:{sourceBConnections.current.length}
  </div>
  <Handle id="a" type="source" position={Position.Right} style="top: 28%;" />
  <Handle id="b" type="source" position={Position.Right} style="top: 72%;" />
</div>
