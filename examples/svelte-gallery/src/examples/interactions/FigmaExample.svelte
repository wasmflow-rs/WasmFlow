<script lang="ts">
  import {
    Background,
    BackgroundVariant,
    Controls,
    Panel,
    SelectionMode,
    SvelteFlow,
    type Edge,
    type Node,
  } from '@wasmflow-rs/svelte';
  import type { ExampleProps } from '../types';

  let { colorMode }: ExampleProps = $props();

  const panOnDrag = [1, 2];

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

  let events = $state<string[]>([]);
  let counter = 0;

  function log(msg: string) {
    counter += 1;
    events = [`#${counter} ${msg}`, ...events].slice(0, 6);
  }
</script>

<SvelteFlow
  bind:nodes
  bind:edges
  {colorMode}
  fitView
  selectionMode={SelectionMode.Partial}
  multiSelectionKey={['Meta', 'Shift']}
  selectionOnDrag
  panOnScroll
  paneDragThreshold={20}
  {panOnDrag}
  onmovestart={() => log('move start')}
  onmoveend={() => log('move end')}
  onpaneclick={() => log('pane click')}
  onselectionstart={() => log('selection start')}
  onselectionend={() => log('selection end')}
>
  <Controls />
  <Background variant={BackgroundVariant.Dots} />
  <Panel position="top-right">
    <div class="hud-panel" style="max-width: 240px;">
      <strong>Figma Controls</strong>
      <span style="font-size: 11px; color: var(--text-muted);">
        Left-drag selects partially intersected nodes; middle/right-drag pans; scroll pans canvas.
      </span>
      <div class="hud-log">
        {#each events as evt (evt)}
          <div>{evt}</div>
        {/each}
        {#if events.length === 0}
          <div>Ready</div>
        {/if}
      </div>
    </div>
  </Panel>
</SvelteFlow>
