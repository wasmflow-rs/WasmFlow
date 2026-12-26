<script lang="ts" setup>
import { Background, Controls, VueFlow, VueFlowProvider, type Edge, type Node } from '@wasmflow-rs/vue';
import { shallowRef } from 'vue';
import SaveRestoreControls from './SaveRestoreControls.vue';

const props = defineProps<{ colorMode?: 'light' | 'dark' }>();

const nodes = shallowRef<Node[]>([
  { id: '1', data: { label: 'Node 1' }, position: { x: 100, y: 80 } },
  { id: '2', data: { label: 'Node 2' }, position: { x: 100, y: 200 } },
]);

const edges = shallowRef<Edge[]>([
  { id: 'e1-2', source: '1', target: '2' },
]);
</script>

<template>
  <VueFlowProvider>
    <div class="flow-fill">
      <VueFlow v-model:nodes="nodes" v-model:edges="edges" :color-mode="props.colorMode" fit-view-on-init>
        <Background />
        <Controls />
        <SaveRestoreControls />
      </VueFlow>
    </div>
  </VueFlowProvider>
</template>
