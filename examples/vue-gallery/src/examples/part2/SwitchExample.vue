<script lang="ts" setup>
import { Background, Panel, VueFlow, type Edge, type Node } from '@wasmflow-rs/vue';
import { ref, shallowRef } from 'vue';

const props = defineProps<{ colorMode?: 'light' | 'dark' }>();

const nodesA: Node[] = [
  { id: '1a', type: 'input', data: { label: 'Flow A - Node 1' }, position: { x: 250, y: 10 }, class: 'light' },
  { id: '2a', data: { label: 'Flow A - Node 2' }, position: { x: 100, y: 110 }, class: 'light' },
  { id: '3a', data: { label: 'Flow A - Node 3' }, position: { x: 400, y: 110 }, class: 'light' },
  { id: '4a', data: { label: 'Flow A - Node 4' }, position: { x: 400, y: 210 }, class: 'light' },
];

const edgesA: Edge[] = [
  { id: 'e1-2', source: '1a', target: '2a' },
  { id: 'e1-3', source: '1a', target: '3a' },
];

const nodesB: Node[] = [
  { id: 'inputb', type: 'input', data: { label: 'Flow B - Input' }, position: { x: 300, y: 10 }, class: 'light' },
  { id: '1b', data: { label: 'B1' }, position: { x: 0, y: 120 }, class: 'light' },
  { id: '2b', data: { label: 'B2' }, position: { x: 190, y: 120 }, class: 'light' },
  { id: '3b', data: { label: 'B3' }, position: { x: 380, y: 120 }, class: 'light' },
  { id: '4b', data: { label: 'B4' }, position: { x: 570, y: 120 }, class: 'light' },
];

const edgesB: Edge[] = [
  { id: 'e1b', source: 'inputb', target: '1b' },
  { id: 'e2b', source: 'inputb', target: '2b' },
  { id: 'e3b', source: 'inputb', target: '3b' },
  { id: 'e4b', source: 'inputb', target: '4b' },
];

const active = ref<'a' | 'b'>('a');
const nodes = shallowRef<Node[]>(nodesA);
const edges = shallowRef<Edge[]>(edgesA);

function switchTo(target: 'a' | 'b') {
  active.value = target;
  nodes.value = target === 'a' ? nodesA : nodesB;
  edges.value = target === 'a' ? edgesA : edgesB;
}
</script>

<template>
  <div class="flow-fill">
    <VueFlow v-model:nodes="nodes" v-model:edges="edges" :color-mode="props.colorMode" fit-view-on-init>
      <Background />
      <Panel position="top-right">
        <div class="hud-panel">
          <div class="hud-row">
            <button type="button" class="btn" :class="{ primary: active === 'a' }" @click="switchTo('a')">flow a</button>
            <button type="button" class="btn" :class="{ primary: active === 'b' }" @click="switchTo('b')">flow b</button>
          </div>
        </div>
      </Panel>
    </VueFlow>
  </div>
</template>
