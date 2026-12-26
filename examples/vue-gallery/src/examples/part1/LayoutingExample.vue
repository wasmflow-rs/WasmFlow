<script lang="ts" setup>
import { Background, Panel, VueFlow, setupVueFlow, type Edge, type Node } from '@wasmflow-rs/vue';
import { markRaw, onUnmounted, ref, shallowRef } from 'vue';
import { layoutElements, type LayoutDirection } from './layoutHelper';
import ProcessEdge from './ProcessEdge.vue';
import ProcessNode from './ProcessNode.vue';

const props = defineProps<{ colorMode?: 'light' | 'dark' }>();

const { fitView, updateNodeData } = setupVueFlow();

const nodeTypes = { process: markRaw(ProcessNode) };
const edgeTypes = { process: markRaw(ProcessEdge) };

const initialEdges: Edge[] = [
  { id: 'e1-2', source: '1', target: '2', type: 'process', animated: true },
  { id: 'e1-3', source: '1', target: '3', type: 'process', animated: true },
  { id: 'e2-2a', source: '2', target: '2a', type: 'process', animated: true },
  { id: 'e2-2b', source: '2', target: '2b', type: 'process', animated: true },
  { id: 'e2-2c', source: '2', target: '2c', type: 'process', animated: true },
  { id: 'e2c-2d', source: '2c', target: '2d', type: 'process', animated: true },
  { id: 'e3-4', source: '3', target: '4', type: 'process', animated: true },
  { id: 'e4-5', source: '4', target: '5', type: 'process', animated: true },
  { id: 'e5-6', source: '5', target: '6', type: 'process', animated: true },
  { id: 'e5-7', source: '5', target: '7', type: 'process', animated: true },
];

const initialNodes: Node[] = ['1', '2', '2a', '2b', '2c', '2d', '3', '4', '5', '6', '7'].map((id) => ({
  id,
  type: 'process',
  position: { x: 0, y: 0 },
  data: { status: null },
}));

const nodes = shallowRef<Node[]>(layoutElements(initialNodes, initialEdges, 'LR'));
const edges = shallowRef<Edge[]>(initialEdges);
const isRunning = ref(false);
const cancelOnError = ref(true);
let runToken = 0;

function sleep(ms: number) {
  return new Promise<void>((resolve) => {
    setTimeout(resolve, ms);
  });
}

function stopRun() {
  runToken += 1;
  isRunning.value = false;
}

function resetStatuses() {
  for (const n of nodes.value) {
    updateNodeData(n.id, { status: null });
  }
}

function applyLayout(direction: LayoutDirection) {
  stopRun();
  resetStatuses();
  nodes.value = layoutElements(nodes.value, edges.value, direction);
  setTimeout(() => {
    void fitView({ duration: 250 });
  }, 0);
}

async function runProcess() {
  stopRun();
  resetStatuses();
  isRunning.value = true;
  const token = runToken;

  for (const n of nodes.value) {
    if (token !== runToken) return;
    updateNodeData(n.id, { status: 'running' });
    await sleep(220);
    if (token !== runToken) return;
    const failed = n.id === '2b' && cancelOnError.value;
    updateNodeData(n.id, { status: failed ? 'error' : 'finished' });
    if (failed) {
      for (const rest of nodes.value) {
        if (rest.id !== n.id && rest.data?.status === null) {
          updateNodeData(rest.id, { status: 'cancelled' });
        }
      }
      isRunning.value = false;
      return;
    }
  }
  isRunning.value = false;
}

onUnmounted(stopRun);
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
      <Panel position="top-right">
        <div class="hud-panel">
          <div class="hud-row">
            <button v-if="isRunning" type="button" class="btn danger" @click="stopRun">Stop</button>
            <button v-else type="button" class="btn primary" @click="runProcess">Run</button>
            <button type="button" class="btn" @click="applyLayout('LR')">Horizontal (LR)</button>
            <button type="button" class="btn" @click="applyLayout('TB')">Vertical (TB)</button>
          </div>
          <label class="hud-field">
            <span>Cancel on error (2b)</span>
            <input v-model="cancelOnError" type="checkbox" />
          </label>
        </div>
      </Panel>
    </VueFlow>
  </div>
</template>
