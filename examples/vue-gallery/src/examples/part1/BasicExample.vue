<script lang="ts" setup>
import {
  Background,
  Controls,
  MiniMap,
  Panel,
  VueFlow,
  setupVueFlow,
  type Connection,
  type Edge,
  type Node,
} from '@wasmflow-rs/vue';
import { ref, shallowRef } from 'vue';

const props = defineProps<{ colorMode?: 'light' | 'dark' }>();

const { addEdges, toObject, setViewport } = setupVueFlow();

const nodes = shallowRef<Node[]>([
  { id: '1', type: 'input', data: { label: 'Node 1' }, position: { x: 250, y: 5 }, class: 'light' },
  { id: '2', data: { label: 'Node 2' }, position: { x: 100, y: 100 }, class: 'light' },
  { id: '3', data: { label: 'Node 3' }, position: { x: 400, y: 100 }, class: 'light' },
  { id: '4', data: { label: 'Node 4' }, position: { x: 400, y: 200 }, class: 'light' },
]);

const edges = shallowRef<Edge[]>([
  { id: 'e1-2', source: '1', target: '2', animated: true },
  { id: 'e1-3', source: '1', target: '3' },
]);

const snapshot = ref('');

function onConnect(connection: Connection) {
  addEdges([connection]);
}

function updatePos() {
  nodes.value = nodes.value.map((n) => ({
    ...n,
    position: {
      x: Math.round(Math.random() * 400),
      y: Math.round(Math.random() * 320),
    },
  }));
}

function logToObject() {
  const obj = toObject();
  snapshot.value = `${obj.nodes.length} nodes, ${obj.edges.length} edges, z=${obj.viewport.zoom.toFixed(2)}`;
}

function resetViewport() {
  void setViewport({ x: 0, y: 0, zoom: 1 });
}

function toggleClass() {
  nodes.value = nodes.value.map((el) => ({ ...el, class: el.class === 'light' ? 'dark' : 'light' }));
}
</script>

<template>
  <div class="flow-fill">
    <VueFlow
      v-model:nodes="nodes"
      v-model:edges="edges"
      :min-zoom="0.2"
      :max-zoom="4"
      :color-mode="props.colorMode"
      fit-view-on-init
      @connect="onConnect"
    >
      <Background />
      <MiniMap />
      <Controls />
      <Panel position="top-right">
        <div class="hud-panel">
          <div class="hud-row">
            <button type="button" class="btn" @click="resetViewport">reset viewport</button>
            <button type="button" class="btn" @click="updatePos">change pos</button>
            <button type="button" class="btn" @click="toggleClass">toggle class</button>
            <button type="button" class="btn" @click="logToObject">toObject</button>
          </div>
          <div v-if="snapshot" style="font-size: 11px; color: var(--text-muted)">{{ snapshot }}</div>
        </div>
      </Panel>
    </VueFlow>
  </div>
</template>
