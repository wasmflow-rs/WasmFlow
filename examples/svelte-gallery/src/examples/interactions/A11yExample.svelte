<script lang="ts">
  import {
    Background,
    Controls,
    MiniMap,
    Panel,
    SvelteFlow,
    type AriaLabelConfig,
    type Edge,
    type Node,
  } from '@wasmflow-rs/svelte';
  import type { ExampleProps } from '../types';

  let { colorMode }: ExampleProps = $props();

  let nodes = $state.raw<Node[]>([
    { id: 'A', position: { x: 0, y: 0 }, data: { label: 'A (Tab + Arrows)' } },
    { id: 'B', position: { x: -120, y: 150 }, data: { label: 'B' } },
    { id: 'C', position: { x: 640, y: 150 }, data: { label: 'C (far right)' } },
    { id: 'D', position: { x: 0, y: 260 }, data: { label: 'D' } },
  ]);

  let edges = $state.raw<Edge[]>([
    { id: 'A-B', source: 'A', target: 'B' },
    { id: 'A-C', source: 'A', target: 'C' },
    { id: 'A-D', source: 'A', target: 'D' },
  ]);

  let autoPanOnNodeFocus = $state(true);

  const ariaLabelConfig: Partial<AriaLabelConfig> = {
    'node.a11yDescription.default': 'WasmFlow Custom Node Desc.',
    'node.a11yDescription.keyboardDisabled': 'WasmFlow Custom Keyboard Desc.',
    'node.a11yDescription.ariaLiveMessage': ({ direction, x, y }) =>
      `Moved selected node ${direction}. New position, x: ${x}, y: ${y}`,
    'edge.a11yDescription.default': 'WasmFlow Custom Edge Desc.',
    'controls.ariaLabel': 'WasmFlow Custom Controls Aria Label',
    'controls.zoomIn.ariaLabel': 'WasmFlow Custom Zoom In',
    'controls.zoomOut.ariaLabel': 'WasmFlow Custom Zoom Out',
    'controls.interactive.ariaLabel': 'WasmFlow Custom Toggle Interactivity',
    'minimap.ariaLabel': 'WasmFlow Custom Minimap',
  };
</script>

<SvelteFlow bind:nodes bind:edges {colorMode} {autoPanOnNodeFocus} {ariaLabelConfig} fitView>
  <Controls />
  <Background />
  <MiniMap />
  <Panel position="top-right">
    <div class="hud-panel">
      <label class="hud-label" for="focus-pannable">
        Auto Pan on Focus
        <input id="focus-pannable" type="checkbox" bind:checked={autoPanOnNodeFocus} />
      </label>
      <span style="font-size: 11px; color: var(--text-muted);">
        Custom ariaLabelConfig active on nodes, edges, controls &amp; minimap.
      </span>
    </div>
  </Panel>
</SvelteFlow>
