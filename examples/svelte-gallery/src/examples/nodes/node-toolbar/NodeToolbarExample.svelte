<script lang="ts">
  import {
    Background,
    Position,
    SvelteFlow,
    type Edge,
    type Node,
    type NodeTypes,
  } from '@wasmflow-rs/svelte';
  import CustomNode from './CustomNode.svelte';
  import SelectedNodesToolbar from './SelectedNodesToolbar.svelte';
  import type { ExampleProps } from '../../types';

  let { colorMode }: ExampleProps = $props();

  const nodeTypes: NodeTypes = {
    custom: CustomNode,
  };

  const positions: Position[] = [Position.Top, Position.Right, Position.Bottom, Position.Left];
  const alignments: ('start' | 'center' | 'end')[] = ['start', 'center', 'end'];

  const initialNodes: Node[] = [
    {
      id: 'default-node',
      type: 'custom',
      data: { label: 'select to show toolbar', toolbarPosition: Position.Top },
      position: { x: 0, y: -160 },
    },
  ];

  positions.forEach((position, posIndex) => {
    alignments.forEach((align, alignIndex) => {
      initialNodes.push({
        id: `node-${align}-${position}`,
        type: 'custom',
        data: {
          label: `toolbar ${position} ${align}`,
          toolbarPosition: position,
          toolbarAlign: align,
          toolbarVisible: true,
        },
        position: { x: posIndex * 340, y: alignIndex * 110 },
      });
    });
  });

  let nodes = $state.raw<Node[]>(initialNodes);
  let edges = $state.raw<Edge[]>([]);
</script>

<SvelteFlow bind:nodes bind:edges {colorMode} {nodeTypes} fitView>
  <Background />
  <SelectedNodesToolbar />
</SvelteFlow>
