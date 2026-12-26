<script lang="ts" setup>
import {
  Background,
  ConnectionMode,
  Controls,
  MiniMap,
  Panel,
  VueFlow,
  setupVueFlow,
  type Connection,
  type Edge,
  type Node,
} from '@wasmflow-rs/vue';
import { onMounted, shallowRef } from 'vue';

const props = defineProps<{ colorMode?: 'light' | 'dark' }>();

const { addEdges, addNodes, updateNode } = setupVueFlow();

const nodes = shallowRef<Node[]>(
  [
    { id: '1', type: 'input', data: { label: 'Node 1' }, position: { x: 250, y: 5 }, class: 'light' },
    {
      id: '2',
      data: { label: 'Node 2 (parent)' },
      position: { x: 40, y: 100 },
      style: { backgroundColor: 'rgba(239, 68, 68, 0.22)', width: '210px', height: '180px' },
    },
    { id: '2a', data: { label: 'Node 2a' }, position: { x: 20, y: 50 }, parentId: '2' },
    { id: '3', data: { label: 'Node 3' }, position: { x: 320, y: 100 }, class: 'light' },
    {
      id: '4',
      data: { label: 'Node 4 (parent)' },
      position: { x: 320, y: 200 },
      style: { backgroundColor: 'rgba(59, 130, 246, 0.18)', width: '310px', height: '290px' },
    },
    { id: '4a', data: { label: 'Node 4a (clamped)' }, position: { x: 15, y: 60 }, extent: 'parent', parentId: '4' },
    {
      id: '4b',
      data: { label: 'Node 4b (nested)' },
      position: { x: 15, y: 120 },
      style: { backgroundColor: 'rgba(168, 85, 247, 0.22)', width: '275px', height: '150px' },
      parentId: '4',
    },
    { id: '4b1', data: { label: 'Node 4b1' }, position: { x: 16, y: 40 }, parentId: '4b' },
    { id: '4b2', data: { label: 'Node 4b2' }, position: { x: 95, y: 95 }, parentId: '4b' },
  ].reverse() as Node[],
);

const edges = shallowRef<Edge[]>([
  { id: 'e1-2', source: '1', target: '2', animated: true },
  { id: 'e1-3', source: '1', target: '3' },
  { id: 'e2a-4a', source: '2a', target: '4a' },
  { id: 'e3-4', source: '3', target: '4' },
  { id: 'e3-4b', source: '3', target: '4b' },
  { id: 'e4a-4b1', source: '4a', target: '4b1' },
  { id: 'e4a-4b2', source: '4a', target: '4b2' },
  { id: 'e4b1-4b2', source: '4b1', target: '4b2' },
]);

function onConnect(connection: Connection) {
  addEdges([connection]);
}

function reparent4b1() {
  updateNode('4b1', { parentId: '4', position: { x: 15, y: 18 } });
}

onMounted(() => {
  addNodes({
    id: '999',
    type: 'input',
    data: { label: 'Added after mount' },
    position: { x: 20, y: 110 },
    expandParent: true,
    parentId: '2',
  });
});
</script>

<template>
  <div class="flow-fill">
    <VueFlow
      v-model:nodes="nodes"
      v-model:edges="edges"
      :connection-mode="ConnectionMode.Loose"
      :color-mode="props.colorMode"
      fit-view-on-init
      @connect="onConnect"
    >
      <MiniMap />
      <Controls />
      <Background />
      <Panel position="top-right">
        <div class="hud-panel">
          <button type="button" class="btn" @click="reparent4b1">Reparent 4b1 → 4</button>
        </div>
      </Panel>
    </VueFlow>
  </div>
</template>
