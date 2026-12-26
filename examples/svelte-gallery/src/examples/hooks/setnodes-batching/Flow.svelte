<script lang="ts">
  import {
    Background,
    BackgroundVariant,
    Controls,
    MiniMap,
    Panel,
    SvelteFlow,
    useSvelteFlow,
    type Edge,
    type Node,
  } from '@wasmflow-rs/svelte';
  import type { ExampleProps } from '../../types';

  let { colorMode }: ExampleProps = $props();

  const seedA: Node = { id: 'a', data: { label: 'A' }, position: { x: 250, y: 5 } };
  const seedB: Node = { id: 'b', data: { label: 'B' }, position: { x: 100, y: 100 } };
  const seedC: Node = { id: 'c', data: { label: 'C' }, position: { x: 400, y: 100 } };

  let nodes = $state.raw<Node[]>([]);
  let edges = $state.raw<Edge[]>([]);
  let logLines = $state<string[]>([]);

  const { updateNode, addNodes } = useSvelteFlow();

  function triggerMultipleSetNodes() {
    nodes = [seedA];
    nodes = [...nodes, seedB];
    nodes = [...nodes, seedC];
    nodes = nodes.map((node) =>
      node.id === 'a'
        ? { ...node, position: { x: node.position.x + 20, y: node.position.y + 20 } }
        : node,
    );
    logLines = [`Queued 4 nodes assignments -> ${nodes.length} nodes`, ...logLines].slice(0, 6);
  }

  function triggerMultipleUpdateNodes() {
    if (nodes.length === 0) {
      addNodes([seedA, seedB, seedC]);
    }
    const stamp = Date.now().toString().slice(-4);
    updateNode('a', (n) => ({ position: { x: n.position.x + 20, y: n.position.y + 10 }, data: { ...n.data, label: `A ${stamp}` } }));
    updateNode('b', (n) => ({ position: { x: n.position.x + 20, y: n.position.y + 10 }, data: { ...n.data, label: `B ${stamp}` } }));
    updateNode('c', (n) => ({ position: { x: n.position.x + 20, y: n.position.y + 10 }, data: { ...n.data, label: `C ${stamp}` } }));
    logLines = [`Queued 3 updateNode calls @ ${stamp}`, ...logLines].slice(0, 6);
  }
</script>

<SvelteFlow bind:nodes bind:edges {colorMode} minZoom={0.2} maxZoom={4} fitView>
  <Background variant={BackgroundVariant.Dots} />
  <MiniMap />
  <Controls />
  <Panel position="top-right">
    <div class="hud-panel">
      <div class="hud-row">
        <button type="button" class="btn primary" onclick={triggerMultipleSetNodes}>
          Queue setNodes calls
        </button>
        <button type="button" class="btn" onclick={triggerMultipleUpdateNodes}>
          Queue updateNode calls
        </button>
      </div>
      <div class="hud-log">
        {#each logLines as line, idx (`${idx}-${line}`)}
          <div>{line}</div>
        {/each}
        {#if logLines.length === 0}
          <div>Click a button to test batching…</div>
        {/if}
      </div>
    </div>
  </Panel>
</SvelteFlow>
