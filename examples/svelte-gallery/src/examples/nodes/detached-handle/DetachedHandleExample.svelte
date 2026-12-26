<script lang="ts">
  import {
    Background,
    MiniMap,
    Position,
    SvelteFlow,
    type Edge,
    type Node,
    type NodeTypes,
  } from '@wasmflow-rs/svelte';
  import CustomNode from './CustomNode.svelte';
  import type { ExampleProps } from '../../types';

  let { colorMode }: ExampleProps = $props();

  const nodeTypes: NodeTypes = {
    custom: CustomNode,
  };

  let nodes = $state.raw<Node[]>([
    { id: '1', type: 'custom', data: { label: 'node 1' }, position: { x: 0, y: 0 }, sourcePosition: Position.Right },
    { id: '2', type: 'custom', data: { label: 'node 2' }, position: { x: 260, y: 180 } },
  ]);

  let edges = $state.raw<Edge[]>([]);
</script>

<SvelteFlow bind:nodes bind:edges {colorMode} {nodeTypes} fitView>
  <Background />
  <MiniMap />
</SvelteFlow>
