<script lang="ts">
  import { Background, Panel, SvelteFlow, type Edge, type Node } from '@wasmflow-rs/svelte';
  import type { ExampleProps } from '../types';

  let { colorMode }: ExampleProps = $props();

  let nodes = $state.raw<Node[]>([
    { id: '1', data: { label: 'Node 1' }, position: { x: 0, y: 0 } },
    { id: '2', data: { label: 'Node 2' }, position: { x: 200, y: 100 } },
    { id: '3', data: { label: 'Node 3' }, position: { x: 0, y: 200 } },
  ]);
  let edges = $state.raw<Edge[]>([]);

  const panOnDragOptions: Record<string, boolean | number[]> = {
    true: true,
    false: false,
    '[1, 2]': [1, 2],
    '[0, 1, 2]': [0, 1, 2],
    '[2]': [2],
  };

  let nodeDragThreshold = $state(1);
  let paneDragThreshold = $state(1);
  let selectionOnDrag = $state(true);
  let panOnDragKey = $state('[1, 2]');
  let snapGridSize = $state(0);
  let messages = $state<string[]>([]);
  let counter = 0;

  function log(msg: string) {
    counter += 1;
    messages = [`#${counter} ${msg}`, ...messages].slice(0, 8);
  }
</script>

<SvelteFlow
  bind:nodes
  bind:edges
  {colorMode}
  fitView
  {nodeDragThreshold}
  {paneDragThreshold}
  {selectionOnDrag}
  panOnDrag={panOnDragOptions[panOnDragKey]}
  snapGrid={snapGridSize > 0 ? [snapGridSize, snapGridSize] : undefined}
  onnodeclick={({ node }) => log(`node click: ${node.id}`)}
  onpaneclick={() => log('pane click')}
  onpanecontextmenu={({ event }) => {
    event.preventDefault();
    log('pane context menu');
  }}
  onmovestart={() => log('move start')}
  onmoveend={() => log('move end')}
  onselectionstart={() => log('selection start')}
  onselectionend={() => log('selection end')}
>
  <Background />
  <Panel position="top-right">
    <div class="hud-panel" style="min-width: 220px;">
      <label class="hud-label" for="dt-node">
        nodeDragThreshold ({nodeDragThreshold})
        <input id="dt-node" type="range" min="0" max="50" bind:value={nodeDragThreshold} />
      </label>
      <label class="hud-label" for="dt-pane">
        paneDragThreshold ({paneDragThreshold})
        <input id="dt-pane" type="range" min="0" max="50" bind:value={paneDragThreshold} />
      </label>
      <label class="hud-label" for="dt-snap">
        snapGrid ({snapGridSize})
        <input id="dt-snap" type="range" min="0" max="40" step="5" bind:value={snapGridSize} />
      </label>
      <label class="hud-label" for="dt-sel">
        selectionOnDrag
        <input id="dt-sel" type="checkbox" bind:checked={selectionOnDrag} />
      </label>
      <label class="hud-label" for="dt-pan">
        panOnDrag
        <select id="dt-pan" class="hud-select" bind:value={panOnDragKey}>
          {#each Object.keys(panOnDragOptions) as key (key)}
            <option value={key}>{key}</option>
          {/each}
        </select>
      </label>
      <div class="hud-log">
        {#each messages as msg (msg)}
          <div>{msg}</div>
        {/each}
        {#if messages.length === 0}
          <div>Click or drag nodes/pane…</div>
        {/if}
      </div>
    </div>
  </Panel>
</SvelteFlow>
