<script lang="ts">
  import {
    Background,
    BackgroundVariant,
    ConnectionMode,
    ControlButton,
    Controls,
    MiniMap,
    Panel,
    Position,
    SelectionMode,
    SvelteFlow,
    useSvelteFlow,
    type Edge,
    type EdgeTypes,
    type FitViewOptions,
    type Node,
    type NodeTypes,
    type Viewport,
  } from '@wasmflow-rs/svelte';
  import CustomNode from './CustomNode.svelte';
  import CustomNodeDragHandle from './CustomNodeDragHandle.svelte';
  import CustomEdge from './CustomEdge.svelte';
  import InitTracker from './InitTracker.svelte';
  import type { ExampleProps } from '../../types';

  let { colorMode }: ExampleProps = $props();

  const nodeTypes: NodeTypes = {
    custom: CustomNode,
    dragHandle: CustomNodeDragHandle,
  };

  const edgeTypes: EdgeTypes = {
    custom: CustomEdge,
  };

  const fitViewOptions: FitViewOptions = {
    padding: 0.2,
    nodes: [{ id: '1' }, { id: '2' }, { id: '3' }],
  };

  let nodes = $state.raw<Node[]>([
    { id: '1', type: 'input', data: { label: 'Input Node' }, position: { x: 150, y: 5 } },
    { id: '2', type: 'default', data: { label: 'Not selectable' }, position: { x: 0, y: 150 }, selectable: false },
    { id: 'A', type: 'default', data: { label: 'Styled with class' }, class: 'overview-styled', position: { x: 150, y: 150 } },
    { id: 'D', type: 'default', data: { label: 'Not draggable' }, position: { x: 150, y: 220 }, draggable: false },
    { id: '3', type: 'output', data: { label: 'Output Node' }, position: { x: 340, y: 150 } },
    { id: 'B', type: 'default', data: { label: 'Styled with style' }, style: 'border: 2px solid #ff5050;', height: 55, position: { x: 460, y: 70 } },
    { id: 'C', type: 'dragHandle', data: { label: 'Custom drag handle' }, dragHandle: '.custom-drag-handle', position: { x: 460, y: 230 } },
    { id: '4', type: 'custom', data: { label: 'Custom Node' }, position: { x: 140, y: 310 } },
    { id: 'hideunhide', data: { label: 'Hidden / Revealed' }, position: { x: 320, y: 35 }, hidden: true },
  ]);

  let edges = $state.raw<Edge[]>([
    { id: '1-2', type: 'default', source: '1', target: '2', label: 'Edge Text' },
    { id: '1-3', type: 'smoothstep', source: '1', target: '3', selectable: false },
    { id: '2-4', type: 'custom', source: '2', target: '4', animated: true },
  ]);

  let viewport = $state<Viewport>({ x: 0, y: 0, zoom: 1 });
  let hidden = $state(false);
  let lastSelection = $state('None');

  const { updateNode } = useSvelteFlow();

  function moveNode() {
    nodes = nodes.map((n) =>
      n.id === '1' ? { ...n, position: { x: n.position.x + 20, y: n.position.y } } : n,
    );
  }

  function changeEdgeType() {
    edges = edges.map((e) =>
      e.id === '1-2' ? { ...e, type: e.type === 'default' ? 'smoothstep' : 'default' } : e,
    );
  }

  function hideUnhide() {
    updateNode('hideunhide', (node) => ({ hidden: !node.hidden }));
  }

  function switchLeftRight() {
    nodes = nodes.map((node) => ({
      ...node,
      sourcePosition: Position.Right,
      targetPosition: Position.Left,
    }));
  }
</script>

<div class="example-stage" style="width: 100%; height: 100%;">
  <SvelteFlow
    style={hidden ? 'display: none;' : undefined}
    bind:nodes
    bind:edges
    bind:viewport
    {colorMode}
    {nodeTypes}
    {edgeTypes}
    fitView
    {fitViewOptions}
    minZoom={0.2}
    maxZoom={4}
    selectionMode={SelectionMode.Full}
    snapGrid={[15, 15]}
    autoPanOnConnect
    autoPanOnNodeDrag
    autoPanOnSelection
    connectionMode={ConnectionMode.Strict}
    attributionPosition="top-center"
    deleteKey={['Backspace', 'd']}
    selectNodesOnDrag
    onselectionchange={({ nodes: selNodes, edges: selEdges }) => {
      lastSelection = `${selNodes.length} node(s), ${selEdges.length} edge(s)`;
    }}
  >
    <Controls orientation="horizontal" {fitViewOptions}>
      {#snippet before()}
        <ControlButton aria-label="Brand marker">wf</ControlButton>
      {/snippet}
      <ControlButton aria-label="Move node 1" onclick={moveNode}>+x</ControlButton>
    </Controls>
    <Background variant={BackgroundVariant.Dots} />
    <MiniMap />
    <Panel position="top-right">
      <div class="hud-panel">
        <div class="hud-row">
          <button type="button" class="btn" onclick={moveNode}>Move Node 1</button>
          <button type="button" class="btn" onclick={changeEdgeType}>Toggle Edge Type</button>
        </div>
        <div class="hud-row">
          <button type="button" class="btn" onclick={hideUnhide}>Hide/Unhide Node</button>
          <button type="button" class="btn" onclick={switchLeftRight}>Left-Right</button>
        </div>
        <div class="hud-row">
          <button type="button" class="btn" onclick={() => { viewport = { x: 40, y: 40, zoom: 1.2 }; }}>Reset Viewport</button>
          <button type="button" class="btn" onclick={() => { hidden = !hidden; }}>
            {hidden ? 'Show Flow' : 'Hide Flow'}
          </button>
        </div>
        <div style="font-size: 11px; color: var(--text-muted);">
          Selection: {lastSelection} · zoom: {viewport.zoom.toFixed(2)}
        </div>
      </div>
    </Panel>
    <InitTracker />
  </SvelteFlow>
  {#if hidden}
    <div style="position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; flex-direction: column; gap: 10px;">
      <p style="margin: 0; color: var(--text-muted);">Flow is hidden via CSS display: none</p>
      <button type="button" class="btn primary" onclick={() => { hidden = false; }}>Show Flow</button>
    </div>
  {/if}
</div>
