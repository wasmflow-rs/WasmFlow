<script lang="ts">
  import {
    Background,
    Controls,
    MiniMap,
    Panel,
    SvelteFlow,
    type Edge,
    type Node,
  } from '@wasmflow-rs/svelte';
  import CustomMiniMapNode from './CustomMiniMapNode.svelte';
  import type { ExampleProps } from '../../types';

  let { colorMode }: ExampleProps = $props();

  let nodes = $state.raw<Node[]>([
    { id: '1', data: { label: 'Node: 1' }, position: { x: 40, y: 40 }, type: 'default' },
    { id: '2', data: { label: 'Node: 2' }, position: { x: 240, y: 120 }, type: 'default' },
  ]);
  let edges = $state.raw<Edge[]>([{ id: 'e1-2', source: '1', target: '2' }]);
  let hideAllNodes = $state(false);

  function addRandomNode() {
    const nodeId = String(nodes.length + 1);
    const newNode: Node = {
      id: nodeId,
      data: { label: `Node: ${nodeId}` },
      position: {
        x: Math.round(Math.random() * 520),
        y: Math.round(Math.random() * 340),
      },
      type: 'default',
      hidden: hideAllNodes,
    };
    nodes = [...nodes, newNode];
  }

  function toggleHideAllNodes() {
    hideAllNodes = !hideAllNodes;
    nodes = nodes.map((node) => ({
      ...node,
      hidden: hideAllNodes,
    }));
  }
</script>

<SvelteFlow bind:nodes bind:edges {colorMode} onlyRenderVisibleElements fitView>
  <Controls />
  <Background />
  <MiniMap nodeComponent={CustomMiniMapNode} />

  <Panel position="top-left">
    <div class="hud-panel">
      <div class="hud-row">
        <button type="button" class="btn primary" onclick={addRandomNode}>Add Node</button>
        <button type="button" class="btn" onclick={toggleHideAllNodes}>
          {hideAllNodes ? 'Show All Nodes' : 'Hide All Nodes'}
        </button>
      </div>
    </div>
  </Panel>
</SvelteFlow>
