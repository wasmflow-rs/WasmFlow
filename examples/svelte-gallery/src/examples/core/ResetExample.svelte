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
  import type { ExampleProps } from '../types';

  let { colorMode }: ExampleProps = $props();

  let nodes = $state.raw<Node[]>([
    { id: 'c1', data: { label: 'Node 1' }, width: 120, height: 80, position: { x: 0, y: 0 } },
    { id: 'c2', data: { label: 'Node 2' }, position: { x: 200, y: 20 } },
  ]);
  let edges = $state.raw<Edge[]>([]);
  let resetCount = $state(0);

  function resetNodesArray() {
    resetCount += 1;
    nodes = [
      { id: 'c1', data: { label: `Reset #${resetCount} (1)` }, width: 120, height: 80, position: { x: 0, y: 0 } },
      { id: 'c2', data: { label: `Reset #${resetCount} (2)` }, position: { x: 180, y: resetCount % 2 === 0 ? 0 : 80 } },
    ];
    edges = [{ id: `e-${resetCount}`, source: 'c1', target: 'c2' }];
  }

  function clearNodes() {
    nodes = [];
    edges = [];
  }
</script>

<div class="example-column">
  <div class="example-stage">
    <SvelteFlow bind:nodes bind:edges {colorMode} fitView>
      <Controls />
      <Background />
      <MiniMap />
      <Panel position="top-right">
        <div class="hud-panel">
          <div class="hud-row">
            <button type="button" class="btn primary" onclick={resetNodesArray}>Reset Nodes</button>
            <button type="button" class="btn" onclick={clearNodes}>Clear</button>
          </div>
          <div style="font-size: 11px; color: var(--text-muted);">
            Resets: {resetCount} · Nodes: {nodes.length}
          </div>
        </div>
      </Panel>
    </SvelteFlow>
  </div>
</div>
