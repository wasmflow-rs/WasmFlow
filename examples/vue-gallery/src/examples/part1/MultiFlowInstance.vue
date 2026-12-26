<script lang="ts" setup>
import { Background, Controls, VueFlow, addEdge, type Connection, type Edge, type Node } from '@wasmflow-rs/vue';
import { shallowRef } from 'vue';

const props = defineProps<{ id: string; colorMode?: 'light' | 'dark' }>();

const nodes = shallowRef<Node[]>([
  { id: '1', type: 'input', data: { label: `${props.id}: Node 1` }, position: { x: 100, y: 20 } },
  { id: '2', data: { label: `${props.id}: Node 2` }, position: { x: 20, y: 120 } },
  { id: '3', type: 'output', data: { label: `${props.id}: Node 3` }, position: { x: 180, y: 120 } },
]);

const edges = shallowRef<Edge[]>([
  { id: 'e1-2', source: '1', target: '2' },
  { id: 'e1-3', source: '1', target: '3' },
]);

function onConnect(connection: Connection) {
  edges.value = addEdge(connection, edges.value);
}
</script>

<template>
  <VueFlow
    :id="props.id"
    v-model:nodes="nodes"
    v-model:edges="edges"
    :color-mode="props.colorMode"
    fit-view-on-init
    @connect="onConnect"
  >
    <Background />
    <Controls />
  </VueFlow>
</template>
