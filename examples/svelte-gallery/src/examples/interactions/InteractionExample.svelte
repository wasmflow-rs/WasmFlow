<script lang="ts">
  import {
    Controls,
    MiniMap,
    Panel,
    PanOnScrollMode,
    SvelteFlow,
    type Edge,
    type Node,
  } from '@wasmflow-rs/svelte';
  import type { ExampleProps } from '../types';

  let { colorMode }: ExampleProps = $props();

  let nodes = $state.raw<Node[]>([
    { id: '1', type: 'input', data: { label: 'Node 1' }, position: { x: 250, y: 5 } },
    { id: '2', data: { label: 'Node 2' }, position: { x: 100, y: 100 } },
    { id: '3', data: { label: 'Node 3' }, position: { x: 400, y: 100 } },
    { id: '4', data: { label: 'Node 4' }, position: { x: 400, y: 200 } },
  ]);

  let edges = $state.raw<Edge[]>([
    { id: 'e1-2', source: '1', target: '2', animated: true },
    { id: 'e1-3', source: '1', target: '3' },
  ]);

  let elementsSelectable = $state(true);
  let nodesDraggable = $state(true);
  let nodesConnectable = $state(true);
  let zoomOnScroll = $state(true);
  let zoomOnPinch = $state(true);
  let panOnScroll = $state(false);
  let panOnScrollMode = $state<PanOnScrollMode>(PanOnScrollMode.Free);
  let zoomOnDoubleClick = $state(true);
  let panOnDrag = $state(true);
  let lastMove = $state('—');
</script>

<SvelteFlow
  bind:nodes
  bind:edges
  {colorMode}
  {elementsSelectable}
  {nodesConnectable}
  {nodesDraggable}
  {zoomOnScroll}
  {zoomOnPinch}
  {panOnScroll}
  {panOnScrollMode}
  {zoomOnDoubleClick}
  {panOnDrag}
  onmoveend={(_, vp) => {
    lastMove = `x:${vp.x.toFixed(0)} y:${vp.y.toFixed(0)} z:${vp.zoom.toFixed(2)}`;
  }}
  fitView
>
  <MiniMap />
  <Controls />

  <Panel position="top-right">
    <div class="hud-panel" style="min-width: 210px;">
      <label class="hud-label" for="int-drag">nodesDraggable <input id="int-drag" type="checkbox" bind:checked={nodesDraggable} /></label>
      <label class="hud-label" for="int-conn">nodesConnectable <input id="int-conn" type="checkbox" bind:checked={nodesConnectable} /></label>
      <label class="hud-label" for="int-sel">elementsSelectable <input id="int-sel" type="checkbox" bind:checked={elementsSelectable} /></label>
      <label class="hud-label" for="int-zos">zoomOnScroll <input id="int-zos" type="checkbox" bind:checked={zoomOnScroll} /></label>
      <label class="hud-label" for="int-zop">zoomOnPinch <input id="int-zop" type="checkbox" bind:checked={zoomOnPinch} /></label>
      <label class="hud-label" for="int-pos">panOnScroll <input id="int-pos" type="checkbox" bind:checked={panOnScroll} /></label>
      <label class="hud-label" for="int-mode">
        panOnScrollMode
        <select id="int-mode" class="hud-select" bind:value={panOnScrollMode}>
          <option value={PanOnScrollMode.Free}>free</option>
          <option value={PanOnScrollMode.Horizontal}>horizontal</option>
          <option value={PanOnScrollMode.Vertical}>vertical</option>
        </select>
      </label>
      <label class="hud-label" for="int-dbl">zoomOnDoubleClick <input id="int-dbl" type="checkbox" bind:checked={zoomOnDoubleClick} /></label>
      <label class="hud-label" for="int-pod">panOnDrag <input id="int-pod" type="checkbox" bind:checked={panOnDrag} /></label>
      <div style="font-size: 11px; color: var(--text-muted);">Last move: {lastMove}</div>
    </div>
  </Panel>
</SvelteFlow>
