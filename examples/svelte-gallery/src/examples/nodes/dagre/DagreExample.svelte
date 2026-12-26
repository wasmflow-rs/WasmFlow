<script lang="ts">
  import {
    Background,
    ConnectionLineType,
    Panel,
    SvelteFlow,
    type Edge,
    type Node,
  } from '@wasmflow-rs/svelte';
  import { getLayeredLayout, type LayoutDirection } from './layout';
  import type { ExampleProps } from '../../types';

  let { colorMode }: ExampleProps = $props();

  const origin = { x: 0, y: 0 };
  const edgeType = 'smoothstep';

  const seedNodes: Node[] = [
    { id: '1', type: 'input', data: { label: 'input' }, position: origin },
    { id: '2', data: { label: 'node 2' }, position: origin },
    { id: '2a', data: { label: 'node 2a' }, position: origin },
    { id: '2b', data: { label: 'node 2b' }, position: origin },
    { id: '2c', data: { label: 'node 2c' }, position: origin },
    { id: '2d', data: { label: 'node 2d' }, position: origin },
    { id: '3', data: { label: 'node 3' }, position: origin },
    { id: '4', data: { label: 'node 4' }, position: origin },
    { id: '5', data: { label: 'node 5' }, position: origin },
    { id: '6', type: 'output', data: { label: 'output' }, position: origin },
    { id: '7', type: 'output', data: { label: 'output' }, position: origin },
  ];

  const seedEdges: Edge[] = [
    { id: 'e12', source: '1', target: '2', type: edgeType, animated: true },
    { id: 'e13', source: '1', target: '3', type: edgeType, animated: true },
    { id: 'e22a', source: '2', target: '2a', type: edgeType, animated: true },
    { id: 'e22b', source: '2', target: '2b', type: edgeType, animated: true },
    { id: 'e22c', source: '2', target: '2c', type: edgeType, animated: true },
    { id: 'e2c2d', source: '2c', target: '2d', type: edgeType, animated: true },
    { id: 'e45', source: '4', target: '5', type: edgeType, animated: true },
    { id: 'e56', source: '5', target: '6', type: edgeType, animated: true },
    { id: 'e57', source: '5', target: '7', type: edgeType, animated: true },
  ];

  const initial = getLayeredLayout(seedNodes, seedEdges, { direction: 'TB' });

  let nodes = $state.raw<Node[]>(initial.nodes);
  let edges = $state.raw<Edge[]>(initial.edges);
  let direction = $state<LayoutDirection>('TB');

  function onLayout(nextDir: LayoutDirection) {
    direction = nextDir;
    const layouted = getLayeredLayout(nodes, edges, { direction: nextDir });
    nodes = layouted.nodes;
    edges = layouted.edges;
  }
</script>

<SvelteFlow
  bind:nodes
  bind:edges
  {colorMode}
  fitView
  connectionLineType={ConnectionLineType.SmoothStep}
  defaultEdgeOptions={{ type: 'smoothstep', animated: true }}
>
  <Panel position="top-right">
    <div class="hud-panel">
      <div class="hud-row">
        <button type="button" class={['btn', { primary: direction === 'TB' }]} onclick={() => onLayout('TB')}>
          Vertical (TB)
        </button>
        <button type="button" class={['btn', { primary: direction === 'LR' }]} onclick={() => onLayout('LR')}>
          Horizontal (LR)
        </button>
      </div>
      <span style="font-size: 11px; color: var(--text-muted);">
        Pure-TS layered Sugiyama layout (zero external deps)
      </span>
    </div>
  </Panel>
  <Background />
</SvelteFlow>
