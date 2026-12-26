<script lang="ts">
  import {
    Background,
    BackgroundVariant,
    Controls,
    MiniMap,
    Panel,
    SvelteFlow,
    type Edge,
    type Node,
    type NodeTypes,
  } from '@wasmflow-rs/svelte';
  import SingleHandleNode from './SingleHandleNode.svelte';
  import MultiHandleNode from './MultiHandleNode.svelte';
  import type { ExampleProps } from '../../types';

  let { colorMode }: ExampleProps = $props();

  const nodeTypes: NodeTypes = {
    single: SingleHandleNode,
    multi: MultiHandleNode,
  };

  let nodes = $state.raw<Node[]>([
    { id: '1', type: 'single', data: {}, position: { x: 0, y: 0 } },
    { id: '2', type: 'single', data: {}, position: { x: 200, y: -90 } },
    { id: '3', type: 'single', data: {}, position: { x: 200, y: 90 } },
    { id: '4', type: 'multi', data: {}, position: { x: 400, y: 0 } },
    { id: '5', type: 'multi', data: {}, position: { x: 600, y: -90 } },
    { id: '6', type: 'multi', data: {}, position: { x: 600, y: 90 } },
  ]);

  let edges = $state.raw<Edge[]>([
    { id: 'e1-2', source: '1', target: '2' },
    { id: 'e1-3', source: '1', target: '3' },
    { id: 'e4a-5', source: '4', sourceHandle: 'a', target: '5' },
    { id: 'e4b-6', source: '4', sourceHandle: 'b', target: '6' },
  ]);
</script>

<SvelteFlow bind:nodes bind:edges {colorMode} {nodeTypes} fitView forceColorMode="dark">
  <Controls />
  <Background variant={BackgroundVariant.Dots} />
  <MiniMap />
  <Panel position="top-right">
    <div class="hud-panel">
      <strong>Handle Connections</strong>
      <span style="font-size: 11px; color: var(--text-muted);">
        Forced dark mode · live per-handle counts via useNodeConnections.
      </span>
    </div>
  </Panel>
</SvelteFlow>
