<script lang="ts" setup>
import {
  Background,
  ConnectionLineType,
  ConnectionMode,
  MarkerType,
  VueFlow,
  addEdge,
  type Connection,
  type Edge,
  type Node,
} from '@wasmflow-rs/vue';
import { markRaw, shallowRef } from 'vue';
import UnidirectionalNode from './UnidirectionalNode.vue';

const props = defineProps<{ colorMode?: 'light' | 'dark' }>();

const nodeTypes = { custom: markRaw(UnidirectionalNode) };

const nodes = shallowRef<Node[]>([
  { id: '00', type: 'custom', data: {}, position: { x: 260, y: 200 } },
  { id: '01', type: 'custom', data: {}, position: { x: 90, y: 50 } },
  { id: '02', type: 'custom', data: {}, position: { x: 430, y: 50 } },
  { id: '03', type: 'custom', data: {}, position: { x: 430, y: 360 } },
  { id: '04', type: 'custom', data: {}, position: { x: 90, y: 360 } },
  { id: '10', type: 'custom', data: {}, position: { x: 260, y: 5 } },
  { id: '20', type: 'custom', data: {}, position: { x: 520, y: 200 } },
  { id: '30', type: 'custom', data: {}, position: { x: 260, y: 420 } },
  { id: '40', type: 'custom', data: {}, position: { x: 0, y: 200 } },
]);

const edges = shallowRef<Edge[]>([
  { id: 'e0-1a', source: '00', target: '01', sourceHandle: 'left', targetHandle: 'bottom', type: 'step', markerEnd: MarkerType.Arrow },
  { id: 'e0-1b', source: '00', target: '01', sourceHandle: 'top', targetHandle: 'right', type: 'step', markerEnd: MarkerType.Arrow },
  { id: 'e0-2a', source: '00', target: '02', sourceHandle: 'top', targetHandle: 'left', type: 'step', markerEnd: MarkerType.Arrow },
  { id: 'e0-2b', source: '00', target: '02', sourceHandle: 'right', targetHandle: 'bottom', type: 'step', markerEnd: MarkerType.Arrow },
  { id: 'e0-3a', source: '00', target: '03', sourceHandle: 'right', targetHandle: 'top', type: 'step', markerEnd: MarkerType.Arrow },
  { id: 'e0-3b', source: '00', target: '03', sourceHandle: 'bottom', targetHandle: 'left', type: 'step', markerEnd: MarkerType.Arrow },
  { id: 'e0-4a', source: '00', target: '04', sourceHandle: 'bottom', targetHandle: 'right', type: 'step', markerEnd: MarkerType.Arrow },
  { id: 'e0-4b', source: '00', target: '04', sourceHandle: 'left', targetHandle: 'top', type: 'step', markerEnd: MarkerType.Arrow },
  { id: 'e0-10', source: '00', target: '10', sourceHandle: 'top', targetHandle: 'bottom', type: 'step', markerEnd: MarkerType.Arrow },
  { id: 'e0-20', source: '00', target: '20', sourceHandle: 'right', targetHandle: 'left', type: 'step', markerEnd: MarkerType.Arrow },
  { id: 'e0-30', source: '00', target: '30', sourceHandle: 'bottom', targetHandle: 'top', type: 'step', markerEnd: MarkerType.Arrow },
  { id: 'e0-40', source: '00', target: '40', sourceHandle: 'left', targetHandle: 'right', type: 'step', markerEnd: MarkerType.Arrow },
]);

function onConnect(connection: Connection) {
  edges.value = addEdge({ ...connection, type: 'step', markerEnd: MarkerType.Arrow }, edges.value);
}
</script>

<template>
  <div class="flow-fill">
    <VueFlow
      v-model:nodes="nodes"
      v-model:edges="edges"
      :node-types="nodeTypes"
      :connection-line-type="ConnectionLineType.SmoothStep"
      :connection-mode="ConnectionMode.Loose"
      :color-mode="props.colorMode"
      fit-view-on-init
      @connect="onConnect"
    >
      <Background />
    </VueFlow>
  </div>
</template>
