<script lang="ts" setup>
import { Background, VueFlow, type Edge, type Node } from '@wasmflow-rs/vue';
import { markRaw, shallowRef } from 'vue';
import RGBEdge from './RGBEdge.vue';
import RGBNode from './RGBNode.vue';
import RGBOutputNode from './RGBOutputNode.vue';

const props = defineProps<{ colorMode?: 'light' | 'dark' }>();

type Channel = 'red' | 'green' | 'blue';
const rgb: Record<Channel, number> = { red: 100, green: 150, blue: 200 };

const nodeTypes = {
  rgb: markRaw(RGBNode),
  rgbOutput: markRaw(RGBOutputNode),
};

const edgeTypes = {
  rgbEdge: markRaw(RGBEdge),
};

function onChannelChange(channel: Channel, val: number) {
  rgb[channel] = val;
  const rgbText = `rgb(${rgb.red}, ${rgb.green}, ${rgb.blue})`;
  nodes.value = nodes.value.map((n) => {
    if (n.data?.color === channel) return { ...n, data: { ...n.data, value: val } };
    if (n.id === '4') return { ...n, data: { ...n.data, rgb: rgbText } };
    return n;
  });
  edges.value = edges.value.map((e) =>
    e.data?.color === channel ? { ...e, data: { ...e.data, text: val } } : e,
  );
}

const nodes = shallowRef<Node[]>([
  { id: '1', type: 'rgb', data: { color: 'red', value: rgb.red, onChange: onChannelChange }, position: { x: 0, y: 120 } },
  { id: '2', type: 'rgb', data: { color: 'green', value: rgb.green, onChange: onChannelChange }, position: { x: 40, y: 0 } },
  { id: '3', type: 'rgb', data: { color: 'blue', value: rgb.blue, onChange: onChannelChange }, position: { x: 20, y: 240 } },
  { id: '4', type: 'rgbOutput', data: { rgb: `rgb(${rgb.red}, ${rgb.green}, ${rgb.blue})` }, position: { x: 340, y: 100 } },
]);

const edges = shallowRef<Edge[]>([
  { id: 'e1-4', type: 'rgbEdge', data: { color: 'red', text: rgb.red }, source: '1', target: '4', animated: true },
  { id: 'e2-4', type: 'rgbEdge', data: { color: 'green', text: rgb.green }, source: '2', target: '4', animated: true },
  { id: 'e3-4', type: 'rgbEdge', data: { color: 'blue', text: rgb.blue }, source: '3', target: '4', animated: true },
]);
</script>

<template>
  <div class="flow-fill">
    <VueFlow
      v-model:nodes="nodes"
      v-model:edges="edges"
      :node-types="nodeTypes"
      :edge-types="edgeTypes"
      :color-mode="props.colorMode"
      fit-view-on-init
    >
      <Background />
    </VueFlow>
  </div>
</template>
