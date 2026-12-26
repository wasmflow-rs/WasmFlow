<script lang="ts" setup>
import { Background, Controls, VueFlow, VueFlowProvider, type Edge, type Node } from '@wasmflow-rs/vue';
import { shallowRef } from 'vue';
import ProviderSidebar from './ProviderSidebar.vue';

const props = defineProps<{ colorMode?: 'light' | 'dark' }>();

const nodes = shallowRef<Node[]>([
  { id: '1', type: 'input', data: { label: 'Node 1' }, position: { x: 220, y: 20 } },
  { id: '2', data: { label: 'Node 2' }, position: { x: 80, y: 120 } },
  { id: '3', data: { label: 'Node 3' }, position: { x: 360, y: 120 } },
  { id: '4', data: { label: 'Node 4' }, position: { x: 360, y: 220 } },
]);

const edges = shallowRef<Edge[]>([
  { id: 'e1-2', source: '1', target: '2', animated: true },
  { id: 'e1-3', source: '1', target: '3' },
]);
</script>

<template>
  <VueFlowProvider>
    <div class="split-flow">
      <ProviderSidebar />
      <div class="split-flow-canvas">
        <VueFlow v-model:nodes="nodes" v-model:edges="edges" :color-mode="props.colorMode" fit-view-on-init>
          <Background />
          <Controls />
        </VueFlow>
      </div>
    </div>
  </VueFlowProvider>
</template>
