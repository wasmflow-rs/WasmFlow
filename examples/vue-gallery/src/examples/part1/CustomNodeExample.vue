<script lang="ts" setup>
import { Controls, MiniMap, Position, VueFlow, type Edge, type Node } from '@wasmflow-rs/vue';
import { markRaw, ref, shallowRef } from 'vue';
import ColorSelectorNode from './ColorSelectorNode.vue';

const props = defineProps<{ colorMode?: 'light' | 'dark' }>();

const bgColor = ref('#1A192B');

function onColorChange(nextColor: string) {
  bgColor.value = nextColor;
  nodes.value = nodes.value.map((n) =>
    n.id === '2' ? { ...n, data: { ...n.data, color: nextColor } } : n,
  );
}

const nodeTypes = {
  colorSelector: markRaw(ColorSelectorNode),
};

const nodes = shallowRef<Node[]>([
  {
    id: '1',
    type: 'input',
    data: { label: 'An input node' },
    position: { x: 0, y: 50 },
    sourcePosition: Position.Right,
  },
  {
    id: '2',
    type: 'colorSelector',
    data: { color: bgColor.value, onChange: onColorChange },
    style: { border: '1px solid #777', background: '#fff', color: '#111', borderRadius: '6px' },
    position: { x: 250, y: 40 },
  },
  {
    id: '3',
    type: 'output',
    data: { label: 'Output A' },
    position: { x: 560, y: 20 },
    targetPosition: Position.Left,
  },
  {
    id: '4',
    type: 'output',
    data: { label: 'Output B' },
    position: { x: 560, y: 110 },
    targetPosition: Position.Left,
  },
]);

const edges = shallowRef<Edge[]>([
  { id: 'e1-2', source: '1', target: '2', animated: true, style: { stroke: '#fff' } },
  { id: 'e2a-3', source: '2', sourceHandle: 'a', target: '3', animated: true, style: { stroke: '#fff' } },
  { id: 'e2b-4', source: '2', sourceHandle: 'b', target: '4', animated: true, style: { stroke: '#fff' } },
]);

function nodeStroke(n: { type?: string }) {
  if (n.type === 'colorSelector') return bgColor.value;
  if (n.type === 'input') return '#0041d0';
  if (n.type === 'output') return '#ff0072';
  return '#eee';
}

function nodeColor(n: { type?: string }) {
  return n.type === 'colorSelector' ? bgColor.value : '#fff';
}
</script>

<template>
  <div class="flow-fill">
    <VueFlow
      v-model:nodes="nodes"
      v-model:edges="edges"
      :node-types="nodeTypes"
      :color-mode="props.colorMode"
      fit-view-on-init
      :style="{ backgroundColor: bgColor }"
    >
      <MiniMap :node-stroke-color="nodeStroke" :node-color="nodeColor" />
      <Controls />
    </VueFlow>
  </div>
</template>
