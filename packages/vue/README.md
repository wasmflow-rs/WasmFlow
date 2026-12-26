# `@wasmflow-rs/vue`

Vue 3 Composition API bindings for **WasmFlow**, backed by Rust/WebAssembly with zero D3 and zero `@vueuse/core` runtime dependencies.

## Features

- Full component suite: `VueFlow` / `WasmFlow`, `VueFlowProvider`, `Handle`, built-in nodes and edges, `EdgeText`, `EdgeLabelRenderer`, `Background`, `Controls`, `MiniMap`, `NodeResizer`, `NodeToolbar`, `EdgeToolbar`, `Panel`, and composables.
- Self-contained flat stylesheets (`@wasmflow-rs/vue/style.css`, `@wasmflow-rs/vue/base.css`, `@wasmflow-rs/vue/xy-theme.css`).

## Quick Start

```vue
<script setup lang="ts">
import { onMounted, ref } from 'vue';
import {
  initWasm,
  VueFlow,
  Background,
  Controls,
  MiniMap,
  addEdge,
  type Connection,
  type Edge,
  type Node,
} from '@wasmflow-rs/vue';
import '@wasmflow-rs/vue/style.css';

const ready = ref(false);
const nodes = ref<Node[]>([
  { id: '1', type: 'input', position: { x: 100, y: 50 }, data: { label: 'Start' } },
  { id: '2', type: 'output', position: { x: 100, y: 180 }, data: { label: 'End' } },
]);
const edges = ref<Edge[]>([
  { id: 'e1-2', source: '1', target: '2', animated: true },
]);

onMounted(async () => {
  await initWasm();
  ready.value = true;
});

function onConnect(connection: Connection) {
  edges.value = addEdge(connection, edges.value);
}
</script>

<template>
  <div style="width: 100vw; height: 100vh">
    <VueFlow v-if="ready" v-model:nodes="nodes" v-model:edges="edges" fit-view @connect="onConnect">
      <Background />
      <Controls />
      <MiniMap />
    </VueFlow>
  </div>
</template>
```

## License

MIT
