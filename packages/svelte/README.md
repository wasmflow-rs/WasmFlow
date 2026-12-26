# `@wasmflow-rs/svelte`

Svelte 5 runes bindings for **WasmFlow**, backed by Rust/WebAssembly with zero D3 and zero `@svelte-put/shortcut` runtime dependencies.

## Features

- Full component suite: `SvelteFlow` / `WasmFlow`, `SvelteFlowProvider`, `Handle`, built-in nodes and edges, `EdgeLabel`, `EdgeReconnectAnchor`, `Background`, `Controls`, `MiniMap`, `NodeResizer`, `NodeToolbar`, `EdgeToolbar`, `ViewportPortal`, `Panel`, and `.svelte.ts` hooks.
- Self-contained flat stylesheets (`@wasmflow-rs/svelte/style.css`, `@wasmflow-rs/svelte/base.css`, `@wasmflow-rs/svelte/xy-theme.css`).

## Quick Start

```svelte
<script lang="ts">
  import { onMount } from 'svelte';
  import {
    initWasm,
    SvelteFlow,
    Background,
    Controls,
    MiniMap,
    addEdge,
    type Connection,
    type Edge,
    type Node,
  } from '@wasmflow-rs/svelte';
  import '@wasmflow-rs/svelte/style.css';

  let ready = $state(false);
  let nodes = $state.raw<Node[]>([
    { id: '1', type: 'input', position: { x: 100, y: 50 }, data: { label: 'Start' } },
    { id: '2', type: 'output', position: { x: 100, y: 180 }, data: { label: 'End' } },
  ]);
  let edges = $state.raw<Edge[]>([
    { id: 'e1-2', source: '1', target: '2', animated: true },
  ]);

  onMount(() => {
    void initWasm().then(() => {
      ready = true;
    });
  });

  function onconnect(connection: Connection) {
    edges = addEdge(connection, edges);
  }
</script>

<div style="width: 100vw; height: 100vh;">
  {#if ready}
    <SvelteFlow bind:nodes bind:edges {onconnect} fitView>
      <Background />
      <Controls />
      <MiniMap />
    </SvelteFlow>
  {/if}
</div>
```

## License

MIT
