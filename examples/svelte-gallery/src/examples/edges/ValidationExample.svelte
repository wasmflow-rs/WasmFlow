<script lang="ts">
  import {
    Background,
    BackgroundVariant,
    Controls,
    Panel,
    Position,
    SvelteFlow,
    type Connection,
    type Edge,
    type Node,
  } from '@wasmflow-rs/svelte';
  import type { ExampleProps } from '../types';

  let { colorMode }: ExampleProps = $props();

  const nodeDefaults = {
    sourcePosition: Position.Right,
    targetPosition: Position.Left,
  };

  let nodes = $state.raw<Node[]>([
    { id: '0', position: { x: 0, y: 150 }, data: { label: 'Only connectable to B' }, ...nodeDefaults },
    { id: 'A', position: { x: 260, y: 0 }, data: { label: 'A (blocked)' }, ...nodeDefaults },
    { id: 'B', position: { x: 260, y: 150 }, data: { label: 'B (valid target)' }, ...nodeDefaults },
    { id: 'C', position: { x: 260, y: 300 }, data: { label: 'C (blocked)' }, ...nodeDefaults },
  ]);

  let edges = $state.raw<Edge[]>([]);
  let lastResult = $state('Drag from Node 0 to A, B, or C');

  const isValidConnection = (connection: Connection | Edge) => {
    const valid = connection.target === 'B';
    lastResult = `${connection.source} → ${connection.target}: ${valid ? 'valid' : 'rejected'}`;
    return valid;
  };

  const defaultEdgeOptions = { animated: true };
</script>

<SvelteFlow
  bind:nodes
  bind:edges
  {colorMode}
  class="validation-flow"
  fitView
  minZoom={0.2}
  maxZoom={2.5}
  {isValidConnection}
  {defaultEdgeOptions}
>
  <Controls />
  <Background variant={BackgroundVariant.Dots} />
  <Panel position="top-right">
    <div class="hud-panel">
      <strong>Validation Status</strong>
      <span style="font-size: 11px; color: var(--text-muted);">{lastResult}</span>
    </div>
  </Panel>
</SvelteFlow>
