<script lang="ts">
  import {
    Background,
    BackgroundVariant,
    Controls,
    Panel,
    SvelteFlow,
    useSvelteFlow,
    type Edge,
    type Node,
    type Viewport,
  } from '@wasmflow-rs/svelte';
  import type { ExampleProps } from '../../types';

  let { colorMode }: ExampleProps = $props();

  let nodes = $state.raw<Node[]>([
    { id: 'A', position: { x: 0, y: 0 }, data: { label: 'Node A' } },
    { id: 'B', position: { x: 0, y: 120 }, data: { label: 'Node B' } },
  ]);

  let edges = $state.raw<Edge[]>([{ id: 'ab', source: 'A', target: 'B' }]);
  let viewport = $state<Viewport>({ x: 180, y: 120, zoom: 1.5 });

  const { fitView } = useSvelteFlow();

  function nudgeViewport() {
    viewport = { ...viewport, x: viewport.x + 25 };
  }

  function resetViewport() {
    viewport = { x: 180, y: 120, zoom: 1.5 };
  }
</script>

<SvelteFlow bind:nodes bind:edges bind:viewport {colorMode}>
  <Controls />
  <Background variant={BackgroundVariant.Dots} />

  <Panel position="top-right">
    <div class="hud-panel">
      <div class="hud-row">
        <button type="button" class="btn primary" onclick={nudgeViewport}>Pan +25px</button>
        <button type="button" class="btn" onclick={() => fitView()}>fitView</button>
        <button type="button" class="btn" onclick={resetViewport}>Reset</button>
      </div>
      <div style="font-size: 11px; color: var(--text-muted);">
        x: {viewport.x.toFixed(1)} · y: {viewport.y.toFixed(1)} · zoom: {viewport.zoom.toFixed(2)}
      </div>
    </div>
  </Panel>
</SvelteFlow>
