<script lang="ts" setup>
import { Background, Controls, MarkerType, MiniMap, VueFlow, type Edge, type Node } from '@wasmflow-rs/vue';
import { markRaw, shallowRef } from 'vue';
import CustomEdge from './CustomEdge.vue';
import CustomEdge2 from './CustomEdge2.vue';

const props = defineProps<{ colorMode?: 'light' | 'dark' }>();

const edgeTypes = {
  custom: markRaw(CustomEdge),
  custom2: markRaw(CustomEdge2),
};

const nodes = shallowRef<Node[]>([
  { id: '1', type: 'input', data: { label: 'Input 1' }, position: { x: 250, y: 0 } },
  { id: '2', data: { label: 'Node 2' }, position: { x: 150, y: 100 } },
  { id: '2a', data: { label: 'Node 2a' }, position: { x: 0, y: 180 } },
  { id: '3', data: { label: 'Node 3' }, position: { x: 250, y: 200 } },
  { id: '4', data: { label: 'Node 4' }, position: { x: 400, y: 300 } },
  { id: '3a', data: { label: 'Node 3a' }, position: { x: 150, y: 300 } },
  { id: '5', data: { label: 'Node 5' }, position: { x: 250, y: 400 } },
  { id: '6', type: 'output', data: { label: 'Output 6' }, position: { x: 50, y: 550 } },
  { id: '7', type: 'output', data: { label: 'Output 7' }, position: { x: 250, y: 550 } },
  { id: '8', type: 'output', data: { label: 'Output 8' }, position: { x: 500, y: 580 } },
  { id: '9', type: 'output', data: { label: 'Output 9' }, position: { x: 660, y: 480 } },
]);

const edges = shallowRef<Edge[]>([
  { id: 'e1-2', source: '1', target: '2', label: 'bezier (default)' },
  { id: 'e2-2a', source: '2', target: '2a', type: 'smoothstep', label: 'smoothstep' },
  { id: 'e2-3', source: '2', target: '3', type: 'step', label: 'step' },
  { id: 'e3-4', source: '3', target: '4', type: 'straight', label: 'straight' },
  { id: 'e3-3a', source: '3', target: '3a', type: 'straight', label: 'label only', style: { stroke: 'none' } },
  { id: 'e4-5', source: '4', target: '5', animated: true, label: 'animated', style: { stroke: '#ef4444' } },
  {
    id: 'e5-6',
    source: '5',
    target: '6',
    label: 'arrow marker',
    labelStyle: { fill: '#ef4444', fontWeight: 700 },
    markerEnd: { type: MarkerType.Arrow },
  },
  {
    id: 'e5-7',
    source: '5',
    target: '7',
    label: 'styled label bg',
    labelBgPadding: [8, 4],
    labelBgBorderRadius: 4,
    labelBgStyle: { fill: '#ffcc00', fillOpacity: 0.75 },
    markerEnd: { type: MarkerType.ArrowClosed },
  },
  {
    id: 'e5-8',
    source: '5',
    target: '8',
    type: 'custom',
    data: { text: 'custom edge' },
    markerEnd: { type: MarkerType.ArrowClosed },
  },
  {
    id: 'e5-9',
    source: '5',
    target: '9',
    type: 'custom2',
    data: { text: 'custom edge 2' },
  },
]);
</script>

<template>
  <div class="flow-fill">
    <VueFlow
      v-model:nodes="nodes"
      v-model:edges="edges"
      :edge-types="edgeTypes"
      snap-to-grid
      :color-mode="props.colorMode"
      fit-view-on-init
    >
      <MiniMap />
      <Controls />
      <Background />
    </VueFlow>
  </div>
</template>
