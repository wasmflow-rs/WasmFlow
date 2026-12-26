<script lang="ts">
  import { Handle, Position, type NodeProps } from '@wasmflow-rs/svelte';

  let { isConnectable }: NodeProps = $props();

  const handleStyle = 'width: 12px; height: 12px; bottom: -6px;';
</script>

<div class="custom-node-card" style="padding: 20px 28px; text-align: center;">
  <div style="font-weight: 600;">Drag a colored handle</div>
  <Handle
    type="source"
    id="red"
    position={Position.Bottom}
    style={`${handleStyle} left: 20%; background: #ef4444;`}
    {isConnectable}
  />
  <Handle
    type="source"
    id="blue"
    position={Position.Bottom}
    style={`${handleStyle} left: 50%; background: #3b82f6;`}
    {isConnectable}
  />
  <Handle
    type="source"
    id="orange"
    position={Position.Bottom}
    style={`${handleStyle} left: 80%; background: #f97316;`}
    {isConnectable}
  />
</div>
