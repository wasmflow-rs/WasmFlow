<script lang="ts" setup>
import {
  Background,
  Panel,
  VueFlow,
  setupVueFlow,
  type Connection,
  type Edge,
  type Node,
  type OnBeforeDelete,
} from '@wasmflow-rs/vue';
import { ref, shallowRef } from 'vue';

const props = defineProps<{ colorMode?: 'light' | 'dark' }>();

const { addEdges, deleteElements } = setupVueFlow();

const nodes = shallowRef<Node[]>([
  { id: '1', type: 'input', data: { label: 'Node 1 (select + Del)' }, position: { x: 240, y: 20 } },
  { id: '2', data: { label: 'Node 2' }, position: { x: 80, y: 130 } },
  { id: '3', data: { label: 'Node 3' }, position: { x: 400, y: 130 } },
  { id: '4', data: { label: 'Node 4' }, position: { x: 400, y: 240 } },
]);

const edges = shallowRef<Edge[]>([
  { id: 'e1-2', source: '1', target: '2', animated: true },
  { id: 'e1-3', source: '1', target: '3' },
]);

const dialogOpen = ref(false);
const dialogMessage = ref('');
let resolver: ((allowed: boolean) => void) | null = null;

const onBeforeDelete: OnBeforeDelete = ({ nodes: delNodes, edges: delEdges }) => {
  dialogMessage.value = `Delete ${delNodes.length} node(s) and ${delEdges.length} edge(s)?`;
  dialogOpen.value = true;
  return new Promise<boolean>((resolve) => {
    resolver = resolve;
  });
};

function respond(allowed: boolean) {
  dialogOpen.value = false;
  resolver?.(allowed);
  resolver = null;
}

function onConnect(connection: Connection) {
  addEdges([connection]);
}

function requestDeleteNode2() {
  void deleteElements({ nodes: [{ id: '2' }] });
}
</script>

<template>
  <div class="flow-fill">
    <VueFlow
      v-model:nodes="nodes"
      v-model:edges="edges"
      :on-before-delete="onBeforeDelete"
      :color-mode="props.colorMode"
      fit-view-on-init
      @connect="onConnect"
    >
      <Background />
      <Panel position="top-left">
        <div class="hud-panel">
          <span>Select elements and press Delete, or test programmatically:</span>
          <button type="button" class="btn" @click="requestDeleteNode2">Delete Node 2</button>
        </div>
      </Panel>
    </VueFlow>

    <div v-if="dialogOpen" class="confirm-backdrop" role="dialog" aria-modal="true">
      <div class="confirm-dialog">
        <p>{{ dialogMessage }}</p>
        <div class="hud-row" style="justify-content: flex-end">
          <button type="button" class="btn" @click="respond(false)">Cancel</button>
          <button type="button" class="btn danger" @click="respond(true)">Delete</button>
        </div>
      </div>
    </div>
  </div>
</template>
