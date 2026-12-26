<script lang="ts" setup>
import {
  Background,
  MarkerType,
  Panel,
  VueFlow,
  setupVueFlow,
  type Connection,
  type Edge,
  type Node,
} from '@wasmflow-rs/vue';
import { markRaw, shallowRef } from 'vue';
import EasyConnectConnectionLine from './EasyConnectConnectionLine.vue';
import EasyConnectFloatingEdge from './EasyConnectFloatingEdge.vue';
import EasyConnectNode from './EasyConnectNode.vue';

const props = defineProps<{ colorMode?: 'light' | 'dark' }>();

const { addEdges } = setupVueFlow();

const nodeTypes = { custom: markRaw(EasyConnectNode) };
const edgeTypes = { floating: markRaw(EasyConnectFloatingEdge) };
const connectionLineComponent = markRaw(EasyConnectConnectionLine);

const defaultEdgeOptions = {
  style: { strokeWidth: 2, stroke: '#111827' },
  type: 'floating',
  markerEnd: { type: MarkerType.ArrowClosed, color: '#111827' },
};

const nodes = shallowRef<Node[]>([
  { id: '1', type: 'custom', position: { x: 0, y: 0 }, data: {} },
  { id: '2', type: 'custom', position: { x: 260, y: 240 }, data: {} },
  { id: '3', type: 'custom', position: { x: 20, y: 220 }, data: {} },
  { id: '4', type: 'custom', position: { x: 280, y: 0 }, data: {} },
]);

const edges = shallowRef<Edge[]>([
  { id: 'e1-2', source: '1', target: '2', type: 'floating' },
]);

function onConnect(connection: Connection) {
  addEdges([connection]);
}
</script>

<template>
  <div class="flow-fill">
    <VueFlow
      v-model:nodes="nodes"
      v-model:edges="edges"
      :node-types="nodeTypes"
      :edge-types="edgeTypes"
      :connection-line-component="connectionLineComponent"
      :elevate-nodes-on-select="false"
      :default-edge-options="defaultEdgeOptions"
      :color-mode="props.colorMode"
      fit-view-on-init
      @connect="onConnect"
    >
      <Background :gap="12" />
      <Panel position="top-left">
        <div class="hud-panel">Drag anywhere from one node body onto another to create a floating edge.</div>
      </Panel>
    </VueFlow>
  </div>
</template>
