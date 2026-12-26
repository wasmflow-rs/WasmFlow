<script lang="ts">
  import {
    Background,
    BackgroundVariant,
    SvelteFlow,
    type Edge,
    type Node,
    type NodeTypes,
  } from '@wasmflow-rs/svelte';
  import CustomNode from './CustomNode.svelte';
  import ConnectionLine from './ConnectionLine.svelte';
  import type { ExampleProps } from '../../types';

  let { colorMode }: ExampleProps = $props();

  const nodeTypes: NodeTypes = {
    custom: CustomNode,
  };

  let nodes = $state.raw<Node[]>([
    { id: 'connectionline-1', type: 'custom', data: { label: 'Source' }, position: { x: 220, y: 20 } },
    { id: 'target-1', type: 'output', data: { label: 'Target Node' }, position: { x: 220, y: 180 } },
  ]);

  let edges = $state.raw<Edge[]>([]);
</script>

<SvelteFlow
  bind:nodes
  bind:edges
  {colorMode}
  {nodeTypes}
  fitView
  connectionLineComponent={ConnectionLine}
  connectionDragThreshold={10}
>
  <Background variant={BackgroundVariant.Lines} />
</SvelteFlow>
