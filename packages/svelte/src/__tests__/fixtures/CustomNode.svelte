<script lang="ts">
  import { Position } from '../../lib/index.js';
  import Handle from '../../lib/components/Handle/Handle.svelte';
  import NodeResizer from '../../lib/plugins/NodeResizer/NodeResizer.svelte';
  import NodeToolbar from '../../lib/plugins/NodeToolbar/NodeToolbar.svelte';
  import type { NodeProps } from '../../lib/types/index.js';

  let { data, selected }: NodeProps = $props();
</script>

<div class="custom-node-inner">
  <NodeToolbar isVisible position={Position.Top}>
    <span data-testid="custom-toolbar">Toolbar:{String(data?.label ?? '')}</span>
  </NodeToolbar>
  <NodeResizer isVisible={selected} minWidth={40} minHeight={20} />
  <Handle type="target" position={Position.Left} id="in" />
  <span data-testid="custom-label">{String(data?.label ?? '')}</span>
  <Handle type="source" position={Position.Right} id="out" />
</div>
