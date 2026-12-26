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

const { addNodes, addEdges } = setupVueFlow();

const nodes = shallowRef<Node[]>([]);
const edges = shallowRef<Edge[]>([]);
const flowEl = ref<HTMLElement | null>(null);

function onConnect(connection: Connection) {
  addEdges([connection]);
}

function addRandomNode() {
  const nodeId = String(nodes.value.length + 1);
  const w = Math.max(200, (flowEl.value?.clientWidth ?? 600) - 180);
  const h = Math.max(160, (flowEl.value?.clientHeight ?? 400) - 100);
  addNodes({
    id: nodeId,
    data: { label: `Node: ${nodeId}` },
    position: {
      x: Math.round(Math.random() * w),
      y: Math.round(Math.random() * h),
    },
  });
}
</script>

<template>
  <div ref="flowEl" class="flow-fill">
    <VueFlow v-model:nodes="nodes" v-model:edges="edges" :color-mode="props.colorMode" @connect="onConnect">
      <MiniMap />
      <Controls />
      <Background variant="lines" />
      <Panel position="top-left">
        <div class="hud-panel">
          <div class="hud-row">
            <button type="button" class="btn primary" @click="addRandomNode">add node</button>
            <span style="color: var(--text-muted)">{{ nodes.length }} nodes</span>
          </div>
        </div>
      </Panel>
    </VueFlow>
  </div>
</template>
