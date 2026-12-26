<script lang="ts" setup>
import { Background, Panel, VueFlow, addEdge, type Connection, type Edge, type Node } from '@wasmflow-rs/vue';
import { markRaw, shallowRef } from 'vue';
import SnappableConnectionLine from './SnappableConnectionLine.vue';

const props = defineProps<{ colorMode?: 'light' | 'dark' }>();

const connectionLineComponent = markRaw(SnappableConnectionLine);

const nodes = shallowRef<Node[]>([
  { id: '1', data: { label: 'Node 1' }, position: { x: 0, y: 0 } },
  { id: '2', data: { label: 'Node 2' }, position: { x: 160, y: 120 } },
  { id: '3', data: { label: 'Node 3' }, position: { x: 320, y: 0 } },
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
        <div class="hud-panel">Drag a connection near another node — it highlights amber, then snaps green.</div>
      </Panel>
    </VueFlow>
  </div>
</template>
