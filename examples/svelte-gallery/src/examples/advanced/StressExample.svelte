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
  } from '@wasmflow-rs/svelte';
  import type { ExampleProps } from '../types';

  let { colorMode }: ExampleProps = $props();

  const xNodes = 25;
  const yNodes = 25;

  const nodeItems: Node[] = [];
  const edgeItems: Edge[] = [];
  let prev: Node | null = null;

  for (let y = 0; y < yNodes; y++) {
    for (let x = 0; x < xNodes; x++) {
      const id = `${x}-${y}`;
      const node: Node = {
        id,
        data: { label: `Node ${id}` },
        position: { x: x * 130, y: y * 64 },
        type: 'default',
      };
      nodeItems.push(node);

      if (prev) {
        edgeItems.push({
          id: `${prev.id}-${id}`,
          source: prev.id,
          target: id,
        });
      }
      prev = node;
    }
  }

  let nodes = $state.raw<Node[]>(nodeItems);
  let edges = $state.raw<Edge[]>(edgeItems);
  let onlyRenderVisibleElements = $state(true);

  function shufflePositions() {
    nodes = nodes.map((node) => ({
      ...node,
      position: {
        x: node.position.x + Math.round((Math.random() - 0.5) * 30),
        y: node.position.y + Math.round((Math.random() - 0.5) * 20),
      },
    }));
  }
</script>

<SvelteFlow
  bind:nodes
  bind:edges
  {colorMode}
  fitView
  minZoom={0.1}
  {onlyRenderVisibleElements}
>
  <Controls />
  <Background variant={BackgroundVariant.Lines} />
  <MiniMap />
  <Panel position="top-right">
    <div class="hud-panel">
      <strong>{nodes.length} nodes · {edges.length} edges</strong>
      <label class="hud-label" for="stress-cull">
        onlyRenderVisibleElements
        <input id="stress-cull" type="checkbox" bind:checked={onlyRenderVisibleElements} />
      </label>
      <button type="button" class="btn primary" onclick={shufflePositions}>Jitter Positions</button>
    </div>
  </Panel>
</SvelteFlow>
