<script lang="ts">
  import {
    Handle,
    Position,
    useOnSelectionChange,
    type BuiltInNode,
    type NodeProps,
  } from '@wasmflow-rs/svelte';

  let {
    data = { label: 'Node' },
    positionAbsoluteX = 0,
    positionAbsoluteY = 0,
  }: NodeProps<BuiltInNode> = $props();

  let selectionSummary = $state('0 selected');

  useOnSelectionChange(() => ({
    onChange: ({ nodes, edges }) => {
      selectionSummary = `${nodes.length}n / ${edges.length}e`;
    },
  }));
</script>

<div class="custom-node-card" style="background: #fff3b0; border-color: #f59e0b; color: #1f2937;">
  <div style="font-weight: 700;">{data.label}</div>
  <div style="font-size: 11px; opacity: 0.75;">
    pos: {Math.round(positionAbsoluteX)}, {Math.round(positionAbsoluteY)} · {selectionSummary}
  </div>
  <Handle type="target" position={Position.Top} />
  <Handle type="source" position={Position.Bottom} style="left: 20%;" id="a" />
  <Handle type="source" position={Position.Bottom} id="b" />
  <Handle type="source" position={Position.Bottom} style="left: 80%;" id="c" />
</div>
