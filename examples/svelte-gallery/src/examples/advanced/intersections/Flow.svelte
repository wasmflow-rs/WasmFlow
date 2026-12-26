<script lang="ts">
  import {
    Background,
    Controls,
    Panel,
    SvelteFlow,
    useSvelteFlow,
    type Edge,
    type Node,
  } from '@wasmflow-rs/svelte';
  import type { ExampleProps } from '../../types';

  let { colorMode }: ExampleProps = $props();

  let nodes = $state.raw<Node[]>([
    { id: '1', data: { label: 'Node 1' }, position: { x: 0, y: 0 }, style: 'width: 200px; height: 100px;' },
    { id: '2', data: { label: 'Node 2 (child of 1)' }, position: { x: 0, y: 150 }, parentId: '1' },
    { id: '3', data: { label: 'Node 3' }, position: { x: 260, y: 0 } },
    { id: '4', data: { label: 'Node 4' }, position: { x: 360, y: 160 }, style: 'width: 72px; height: 72px;' },
  ]);
  let edges = $state.raw<Edge[]>([]);
  let intersectingLabel = $state('Drag any node over another');

  const { getIntersectingNodes } = useSvelteFlow();
</script>

<SvelteFlow
  bind:nodes
  bind:edges
  {colorMode}
  fitView
  class="intersection-flow"
  onnodedrag={({ targetNode }) => {
    if (!targetNode) {
      return;
    }
    const ids = getIntersectingNodes(targetNode).map((n) => n.id);
    intersectingLabel = ids.length > 0 ? `Overlapping: ${ids.join(', ')}` : 'No intersections';
    nodes = nodes.map((node) => ({
      ...node,
      class: ids.includes(node.id) ? 'highlight' : '',
    }));
  }}
  onnodedragstop={() => {
    nodes = nodes.map((node) => ({ ...node, class: '' }));
  }}
>
  <Background />
  <Controls />
  <Panel position="top-right">
    <div class="hud-panel">
      <strong>Intersection Detector</strong>
      <span style="font-size: 11px; color: var(--text-muted);">{intersectingLabel}</span>
    </div>
  </Panel>
</SvelteFlow>
