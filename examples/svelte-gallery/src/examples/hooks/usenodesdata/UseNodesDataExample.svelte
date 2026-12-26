<script lang="ts">
  import {
    Background,
    BackgroundVariant,
    Controls,
    MiniMap,
    SvelteFlow,
    type Edge,
    type Node,
    type NodeTypes,
  } from '@wasmflow-rs/svelte';
  import TextNode from './TextNode.svelte';
  import UppercaseNode from './UppercaseNode.svelte';
  import ResultNode from './ResultNode.svelte';
  import type { ExampleProps } from '../../types';

  let { colorMode }: ExampleProps = $props();

  const nodeTypes: NodeTypes = {
    text: TextNode,
    uppercase: UppercaseNode,
    result: ResultNode,
  };

  let nodes = $state.raw<Node[]>([
    { id: '1', type: 'text', data: { text: 'hello' }, position: { x: -120, y: -60 } },
    { id: '1a', type: 'uppercase', data: { text: '' }, position: { x: 110, y: -20 } },
    { id: '2', type: 'text', data: { text: 'world' }, position: { x: 0, y: 110 } },
    { id: '3', type: 'result', data: {}, position: { x: 340, y: 40 } },
  ]);

  let edges = $state.raw<Edge[]>([
    { id: 'e1-1a', source: '1', target: '1a' },
    { id: 'e1a-3', source: '1a', target: '3' },
    { id: 'e2-3', source: '2', target: '3' },
  ]);
</script>

<SvelteFlow bind:nodes bind:edges {colorMode} {nodeTypes} fitView>
  <Controls />
  <Background variant={BackgroundVariant.Dots} />
  <MiniMap />
</SvelteFlow>
