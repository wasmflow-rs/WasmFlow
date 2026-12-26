<script lang="ts" setup>
import { Background, Panel, VueFlow, addEdge, type Connection, type Edge, type Node } from '@wasmflow-rs/vue';
import { markRaw, shallowRef } from 'vue';
import CustomConnectionLine from './CustomConnectionLine.vue';

const props = defineProps<{ colorMode?: 'light' | 'dark' }>();

const connectionLineComponent = markRaw(CustomConnectionLine);

const nodes = shallowRef<Node[]>([
  { id: '1', type: 'input', data: { label: 'Drag from bottom handle' }, position: { x: 250, y: 40 } },
  { id: '2', type: 'output', data: { label: 'Drop here' }, position: { x: 250, y: 240 } },
]);

const edges = shallowRef<Edge[]>([]);

function onConnect(connection: Connection) {
  edges.value = addEdge(connection, edges.value);
}
</script>

<template>
  <div class="flow-fill">
    <VueFlow
      v-model:nodes="nodes"
      v-model:edges="edges"
      :connection-line-component="connectionLineComponent"
      :color-mode="props.colorMode"
      fit-view-on-init
      @connect="onConnect"
    >
      <Background />
      <Panel position="top-left">
        <div class="hud-panel">Drag from a handle to preview the custom bezier + dot connection line.</div>
      </Panel>
    </VueFlow>
  </div>
</template>
