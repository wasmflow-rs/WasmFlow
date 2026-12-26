<script lang="ts" setup>
import {
  Background,
  Panel,
  VueFlow,
  setupVueFlow,
  type Connection,
  type Edge,
  type Node,
} from '@wasmflow-rs/vue';
import { markRaw, ref, shallowRef } from 'vue';
import ValidationInputNode from './ValidationInputNode.vue';
import ValidationNode from './ValidationNode.vue';

const props = defineProps<{ colorMode?: 'light' | 'dark' }>();

const { addEdges } = setupVueFlow();

const nodeTypes = {
  custominput: markRaw(ValidationInputNode),
  customnode: markRaw(ValidationNode),
};

const nodes = shallowRef<Node[]>([
  { id: '0', type: 'custominput', position: { x: 0, y: 120 }, data: {} },
  { id: 'A', type: 'customnode', position: { x: 260, y: 0 }, data: {} },
  { id: 'B', type: 'customnode', position: { x: 260, y: 120 }, data: {} },
  { id: 'C', type: 'customnode', position: { x: 260, y: 240 }, data: {} },
]);

const edges = shallowRef<Edge[]>([]);
const lastEvent = ref('Drag from node 0 to A, B, or C. Only B accepts the connection.');

function onConnect(params: Connection) {
  addEdges([params]);
  lastEvent.value = `Connected ${params.source} → ${params.target}`;
}
</script>

<template>
  <div class="flow-fill validation-flow">
    <VueFlow
      v-model:nodes="nodes"
      v-model:edges="edges"
      :node-types="nodeTypes"
      :select-nodes-on-drag="false"
      :color-mode="props.colorMode"
      fit-view-on-init
      @connect="onConnect"
    >
      <Background />
      <Panel position="top-left">
        <div class="hud-panel">{{ lastEvent }}</div>
      </Panel>
    </VueFlow>
  </div>
</template>
