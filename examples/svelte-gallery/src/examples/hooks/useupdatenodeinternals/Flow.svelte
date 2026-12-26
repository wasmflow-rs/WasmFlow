<script lang="ts">
  import {
    Background,
    BackgroundVariant,
    Controls,
    MiniMap,
    Panel,
    SvelteFlow,
    useSvelteFlow,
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
    { id: '1', type: 'custom', data: { label: 'Input Node' }, position: { x: 150, y: 0 } },
    { id: '2', type: 'default', data: { label: 'Node 2' }, position: { x: 0, y: 150 } },
    { id: '3', type: 'output', data: { label: 'Output Node' }, position: { x: 300, y: 150 } },
  ]);

  let edges = $state.raw<Edge[]>([
    { id: '1-2', source: '1', target: '2', sourceHandle: 'h-0' },
    { id: '1-3', source: '1', target: '3', sourceHandle: 'h-0' },
  ]);

  const { updateNode } = useSvelteFlow();

  function updateNodePosition() {
    updateNode('1', (node) => ({
      position: { x: node.position.x + 15, y: node.position.y },
    }));
  }
</script>

<SvelteFlow bind:nodes bind:edges {colorMode} {nodeTypes} fitView>
  <Controls />
  <Background variant={BackgroundVariant.Dots} />
  <MiniMap />
  <Panel position="top-right">
    <div class="hud-panel">
      <button type="button" class="btn" onclick={updateNodePosition}>Move Node 1 (+15px)</button>
    </div>
  </Panel>
</SvelteFlow>
