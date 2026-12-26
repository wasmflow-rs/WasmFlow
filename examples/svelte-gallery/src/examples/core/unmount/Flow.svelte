<script lang="ts">
  import {
    Background,
    BackgroundVariant,
    Controls,
    MiniMap,
    SvelteFlow,
    type Edge,
    type Node,
  } from '@wasmflow-rs/svelte';
  import type { ExampleProps } from '../../types';

  let { colorMode }: ExampleProps = $props();

  let mounted = $state(true);
  let mountCount = $state(1);

  let nodes = $state.raw<Node[]>([
    { id: '1', type: 'input', data: { label: 'Input Node' }, position: { x: 150, y: 5 } },
    { id: '2', data: { label: 'Node' }, position: { x: 0, y: 150 } },
    { id: '3', type: 'output', data: { label: 'Output Node' }, position: { x: 300, y: 150 } },
  ]);

  let edges = $state.raw<Edge[]>([
    { id: '1-2', source: '1', target: '2', label: 'Edge Text' },
    { id: '1-3', type: 'smoothstep', source: '1', target: '3' },
  ]);

  function toggleMount() {
    mounted = !mounted;
    if (mounted) {
      mountCount += 1;
    }
  }
</script>

<div class="example-column">
  <div style="display: flex; align-items: center; gap: 10px; padding: 8px 12px; border-bottom: 1px solid var(--border); background: var(--surface);">
    <button type="button" class="btn primary" onclick={toggleMount}>
      {mounted ? 'Unmount Flow' : 'Mount Flow'}
    </button>
    <span style="font-size: 12px; color: var(--text-muted);">
      Status: {mounted ? 'mounted' : 'unmounted'} · Mount #{mountCount}
    </span>
  </div>
  {#if mounted}
    <div class="example-stage">
      {#if mountCount === 1}
        <SvelteFlow
          bind:nodes
          bind:edges
          {colorMode}
          fitView
          onconnect={() => {
            // first mount attaches onconnect callback cleanly
          }}
        >
          <Controls />
          <Background variant={BackgroundVariant.Dots} />
          <MiniMap />
        </SvelteFlow>
      {:else}
        <SvelteFlow bind:nodes bind:edges {colorMode} fitView>
          <Controls />
          <Background variant={BackgroundVariant.Dots} />
          <MiniMap />
        </SvelteFlow>
      {/if}
    </div>
  {:else}
    <div style="flex: 1; display: flex; align-items: center; justify-content: center; color: var(--text-muted); font-size: 13px;">
      SvelteFlow unmounted cleanly and released its WASM store.
    </div>
  {/if}
</div>
