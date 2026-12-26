<script lang="ts">
  import {
    Background,
    BackgroundVariant,
    Controls,
    MiniMap,
    SvelteFlow,
    useSvelteFlow,
    type Edge,
    type Node,
  } from '@wasmflow-rs/svelte';
  import Sidebar from './Sidebar.svelte';
  import type { ExampleProps } from '../../types';

  let { colorMode }: ExampleProps = $props();

  let nodes = $state.raw<Node[]>([
    { id: '1', type: 'input', data: { label: 'Input Node' }, position: { x: 150, y: 5 } },
    { id: '2', type: 'default', data: { label: 'Node' }, position: { x: 0, y: 150 } },
    { id: '3', type: 'output', data: { label: 'Output Node' }, position: { x: 300, y: 150 } },
  ]);

  let edges = $state.raw<Edge[]>([
    { id: '1-2', type: 'default', source: '1', target: '2', label: 'Edge Text' },
    { id: '1-3', type: 'smoothstep', source: '1', target: '3' },
  ]);

  let nextId = 4;
  const { screenToFlowPosition } = useSvelteFlow();

  function onDragOver(event: DragEvent) {
    event.preventDefault();
    if (event.dataTransfer) {
      event.dataTransfer.dropEffect = 'move';
    }
  }

  function onDrop(event: DragEvent) {
    event.preventDefault();
    if (!event.dataTransfer) {
      return;
    }
    const type = event.dataTransfer.getData('application/wasmflow-svelte') || 'default';
    const position = screenToFlowPosition({
      x: event.clientX,
      y: event.clientY,
    });
    const id = String(nextId++);
    nodes = [
      ...nodes,
      {
        id,
        type,
        position,
        data: { label: `${type} node #${id}` },
      },
    ];
  }
</script>

<div class="example-fill">
  <div
    class="example-stage"
    role="application"
    aria-label="Flow drop canvas"
    ondragover={onDragOver}
    ondrop={onDrop}
  >
    <SvelteFlow bind:nodes bind:edges {colorMode} fitView>
      <Controls />
      <Background variant={BackgroundVariant.Dots} />
      <MiniMap />
    </SvelteFlow>
  </div>
  <Sidebar />
</div>
