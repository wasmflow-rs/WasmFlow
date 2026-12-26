<script lang="ts">
  import {
    Background,
    Panel,
    Position,
    SvelteFlow,
    type Edge,
    type EdgeTypes,
    type Node,
  } from '@wasmflow-rs/svelte';
  import CustomEdge from './CustomEdge.svelte';
  import type { ExampleProps } from '../../types';

  let { colorMode }: ExampleProps = $props();

  const edgeTypes: EdgeTypes = {
    custom: CustomEdge,
  };

  const initialNodes: Node[] = [
    { id: '1', data: { label: 'Node 1', toolbarPosition: Position.Top }, position: { x: 0, y: 0 } },
    { id: '2', data: { label: 'Node 2', toolbarPosition: Position.Top }, position: { x: 120, y: 170 } },
    { id: '3', data: { label: 'Node 3', toolbarPosition: Position.Top }, position: { x: 240, y: 0 } },
  ];

  const initialEdges: Edge[] = [
    { id: 'e1-2', source: '1', target: '2', type: 'custom' },
    { id: 'e3-2', source: '3', target: '2', type: 'custom' },
    { id: 'e1-3', source: '1', target: '3', type: 'custom' },
  ];

  let nodes = $state.raw<Node[]>(initialNodes);
  let edges = $state.raw<Edge[]>(initialEdges);
</script>

<SvelteFlow bind:nodes bind:edges {colorMode} {edgeTypes} fitView>
  <Background />
  <Panel position="top-right">
    <div class="hud-panel">
      <button
        type="button"
        class="btn"
        onclick={() => {
          edges = initialEdges.map((edge) => ({ ...edge }));
        }}
      >
        Restore Edges ({edges.length}/3)
      </button>
    </div>
  </Panel>
</SvelteFlow>
