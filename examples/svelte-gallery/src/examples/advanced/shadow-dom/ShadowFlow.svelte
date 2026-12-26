<script lang="ts">
  import { Background, Controls, SvelteFlow, type Edge, type Node } from '@wasmflow-rs/svelte';

  let {
    oninteract,
    getColorMode,
  }: {
    oninteract: (label: string) => void;
    getColorMode: () => 'light' | 'dark';
  } = $props();

  let nodes = $state.raw<Node[]>([
    { id: 'a', position: { x: 40, y: 40 }, data: { label: 'Shadow Node A' } },
    { id: 'b', position: { x: 240, y: 120 }, data: { label: 'Shadow Node B' } },
  ]);
  let edges = $state.raw<Edge[]>([{ id: 'e-ab', source: 'a', target: 'b' }]);
</script>

<SvelteFlow
  bind:nodes
  bind:edges
  colorMode={getColorMode()}
  fitView
  nodeDragThreshold={12}
  onnodeclick={({ node }) => oninteract(`Node ${node.id}`)}
  onpaneclick={() => oninteract('Pane')}
>
  <Background />
  <Controls />
</SvelteFlow>
