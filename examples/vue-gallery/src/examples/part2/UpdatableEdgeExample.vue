<script lang="ts" setup>
import {
  Background,
  ConnectionMode,
  Controls,
  Panel,
  VueFlow,
  reconnectEdge,
  type Connection,
  type Edge,
  type Node,
} from '@wasmflow-rs/vue';
import { ref, shallowRef } from 'vue';

const props = defineProps<{ colorMode?: 'light' | 'dark' }>();

const nodes = shallowRef<Node[]>([
  { id: '1', type: 'input', data: { label: 'Node A' }, position: { x: 240, y: 20 } },
  { id: '2', data: { label: 'Node B' }, position: { x: 80, y: 150 } },
  {
    id: '3',
    data: { label: 'Node C' },
    position: { x: 380, y: 150 },
    style: { background: '#d6d5e6', color: '#222138', border: '1px solid #222138', width: '160px' },
  },
]);

const edges = shallowRef<Edge[]>([
  { id: 'e1-2', source: '1', target: '2', label: 'Updatable edge', reconnectable: 'target' },
]);

const status = ref('Click button or drag edge endpoint to retarget between Node B and Node C.');

function onReconnect(payload: { oldEdge: Edge; newConnection: Connection }) {
  edges.value = reconnectEdge(payload.oldEdge, payload.newConnection, edges.value);
  status.value = `Reconnected ${payload.oldEdge.id} → ${payload.newConnection.target}`;
}

function toggleTarget() {
  const edge = edges.value[0];
  if (!edge) return;
  const nextTarget = edge.target === '2' ? '3' : '2';
  edges.value = reconnectEdge(edge, { source: '1', target: nextTarget, sourceHandle: null, targetHandle: null }, edges.value);
  status.value = `Retargeted edge to Node ${nextTarget === '2' ? 'B' : 'C'}`;
}
</script>

<template>
  <div class="flow-fill">
    <VueFlow
      v-model:nodes="nodes"
      v-model:edges="edges"
      :snap-to-grid="true"
      :connection-mode="ConnectionMode.Loose"
      :color-mode="props.colorMode"
      fit-view-on-init
      @reconnect="onReconnect"
    >
      <Background />
      <Controls />
      <Panel position="top-left">
        <div class="hud-panel">
          <div class="hud-row">
            <button type="button" class="btn primary" @click="toggleTarget">Switch edge target</button>
          </div>
          <span style="font-size: 11px; color: var(--text-muted)">{{ status }}</span>
        </div>
      </Panel>
    </VueFlow>
  </div>
</template>
