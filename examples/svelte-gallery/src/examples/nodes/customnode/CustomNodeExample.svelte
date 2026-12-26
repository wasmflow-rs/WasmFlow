<script lang="ts">
  import {
    Background,
    BackgroundVariant,
    Controls,
    MiniMap,
    Panel,
    Position,
    SvelteFlow,
    type Edge,
    type Node,
    type NodeTypes,
  } from '@wasmflow-rs/svelte';
  import CustomNode from './CustomNode.svelte';
  import { customNodeBg } from './state.svelte';
  import type { ExampleProps } from '../../types';

  let { colorMode }: ExampleProps = $props();

  const nodeTypes: NodeTypes = {
    colorNode: CustomNode,
  };

  let nodes = $state.raw<Node[]>([
    { id: '1', type: 'input', data: { label: 'An input node' }, position: { x: 0, y: 50 }, sourcePosition: Position.Right },
    { id: '2', type: 'colorNode', data: { label: 'Color Node' }, position: { x: 250, y: 40 } },
    { id: '3', type: 'output', data: { label: 'Output A' }, position: { x: 560, y: 20 }, targetPosition: Position.Left },
    { id: '4', type: 'output', data: { label: 'Output B' }, position: { x: 560, y: 120 }, targetPosition: Position.Left },
  ]);

  let edges = $state.raw<Edge[]>([
    { id: 'e1-2', source: '1', target: '2', animated: true },
    { id: 'e2a-3', source: '2', sourceHandle: 'a', target: '3', animated: true },
    { id: 'e2b-4', source: '2', sourceHandle: 'b', target: '4', animated: true },
  ]);
</script>

<SvelteFlow
  bind:nodes
  bind:edges
  {colorMode}
  {nodeTypes}
  style={`--xy-background-color: ${customNodeBg.color};`}
  fitView
>
  <Controls />
  <Background variant={BackgroundVariant.Dots} />
  <MiniMap />
  <Panel position="top-right">
    <div class="hud-panel">
      <span>Canvas BG: <code>{customNodeBg.color}</code></span>
      <button
        type="button"
        class="btn"
        onclick={() => {
          customNodeBg.color = '#1a192b';
        }}
      >
        Reset Color
      </button>
    </div>
  </Panel>
</SvelteFlow>
