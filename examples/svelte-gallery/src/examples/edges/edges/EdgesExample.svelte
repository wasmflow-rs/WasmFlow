<script lang="ts">
  import {
    Background,
    BackgroundVariant,
    Controls,
    MarkerType,
    MiniMap,
    Panel,
    SvelteFlow,
    type Connection,
    type DefaultEdgeOptions,
    type Edge,
    type EdgeTypes,
    type Node,
  } from '@wasmflow-rs/svelte';
  import ButtonEdge from './ButtonEdge.svelte';
  import CustomBezierEdge from './CustomBezierEdge.svelte';
  import type { ExampleProps } from '../../types';

  let { colorMode }: ExampleProps = $props();

  let nodes = $state.raw<Node[]>([
    { id: '1', type: 'input', data: { label: 'Input 1' }, position: { x: 250, y: 0 } },
    { id: '2', data: { label: 'Node 2' }, position: { x: 150, y: 100 } },
    { id: '2a', data: { label: 'Node 2a' }, position: { x: 0, y: 180 } },
    { id: '2b', data: { label: 'Node 2b' }, position: { x: -40, y: 300 } },
    { id: '3', data: { label: 'Node 3' }, position: { x: 250, y: 200 } },
    { id: '4', data: { label: 'Node 4' }, position: { x: 400, y: 300 } },
    { id: '3a', data: { label: 'Node 3a' }, position: { x: 150, y: 300 } },
    { id: '5', data: { label: 'Node 5' }, position: { x: 250, y: 400 } },
    { id: '6', type: 'output', data: { label: 'Output 6' }, position: { x: 50, y: 550 } },
    { id: '7', type: 'output', data: { label: 'Output 7' }, position: { x: 250, y: 550 } },
    { id: '8', type: 'output', data: { label: 'Output 8' }, position: { x: 525, y: 600 } },
    { id: '9', type: 'output', data: { label: 'Output 9' }, position: { x: 675, y: 500 } },
    { id: '10', type: 'output', data: { label: 'Output 10' }, position: { x: 825, y: 400 } },
    { id: '11', type: 'output', data: { label: 'Output 11' }, position: { x: 825, y: 300 } },
    { id: '12', type: 'output', data: { label: 'Output 12' }, position: { x: 900, y: 200 } },
    { id: '13', type: 'output', data: { label: 'Output 13' }, position: { x: 825, y: 100 } },
  ]);

  let edges = $state.raw<Edge[]>([
    { id: 'e1-2', source: '1', target: '2', label: 'bezier edge (default)' },
    { id: 'e2-2a', source: '2', target: '2a', type: 'smoothstep', label: 'smoothstep edge' },
    { id: 'e2a-2b', source: '2a', target: '2b', type: 'simplebezier', label: 'simple bezier edge' },
    { id: 'e2-3', source: '2', target: '3', type: 'step', label: 'step edge' },
    { id: 'e3-4', source: '3', target: '4', type: 'straight', label: 'straight edge' },
    { id: 'e3-3a', source: '3', target: '3a', type: 'straight', label: 'label only edge', style: 'stroke: none;' },
    { id: 'e3-5', source: '4', target: '5', animated: true, label: 'animated styled edge', style: 'stroke: #ef4444;' },
    {
      id: 'e5-7',
      source: '5',
      target: '7',
      label: 'styled marker',
      labelStyle: 'background: #ffcc00; color: #111; padding: 2px 4px; border-radius: 3px;',
      markerEnd: { type: MarkerType.ArrowClosed },
    },
    { id: 'e5-8', source: '5', target: '8', type: 'button' },
    { id: 'e5-9', source: '5', target: '9', type: 'customBezier', label: 'custom bezier' },
    {
      id: 'e5-6',
      source: '5',
      target: '6',
      label: 'hi',
      labelStyle: 'background: #ef4444; color: #fff; font-weight: 700; padding: 4px 6px; border-radius: 3px;',
      style: 'stroke: #ffcc00;',
    },
    {
      id: 'e4-10',
      source: '4',
      target: '10',
      label: 'Explicit Blue Marker',
      markerEnd: { type: MarkerType.ArrowClosed, color: '#2563eb', width: 28, height: 28 },
    },
    {
      id: 'e4-11',
      source: '4',
      target: '11',
      label: 'Undefined Marker Color',
      markerEnd: { type: MarkerType.ArrowClosed, color: undefined, width: 24, height: 24 },
    },
    {
      id: 'e4-12',
      source: '4',
      target: '12',
      label: 'Null Marker Color',
      markerEnd: { type: MarkerType.ArrowClosed, color: null, width: 24, height: 24 },
    },
    {
      id: 'e4-13',
      source: '4',
      target: '13',
      label: 'Default Marker Color',
      markerEnd: { type: MarkerType.ArrowClosed, width: 24, height: 24 },
    },
  ]);

  const edgeTypes: EdgeTypes = {
    button: ButtonEdge,
    customBezier: CustomBezierEdge,
  };

  const defaultEdgeOptions: DefaultEdgeOptions = {
    markerEnd: {
      type: MarkerType.Arrow,
      color: '#ef4444',
      width: 20,
      height: 20,
    },
  };

  function getEdgeId(connection: Connection) {
    return `edge-${connection.source}-${connection.target}`;
  }
</script>

<SvelteFlow
  bind:nodes
  bind:edges
  {colorMode}
  {edgeTypes}
  fitView
  {defaultEdgeOptions}
  nodeDragThreshold={2}
  defaultMarkerColor="purple"
  onbeforeconnect={(connection) => ({
    ...connection,
    id: getEdgeId(connection),
  })}
>
  <Controls />
  <Background variant={BackgroundVariant.Dots} />
  <MiniMap />
  <Panel position="top-right">
    <div class="hud-panel">
      <strong>Edges: {edges.length}</strong>
      <span style="font-size: 11px; color: var(--text-muted);">
        Click the × button on edge e5-8 to update markers on e5-6.
      </span>
    </div>
  </Panel>
</SvelteFlow>
