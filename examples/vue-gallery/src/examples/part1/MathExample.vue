<script lang="ts" setup>
import { Background, VueFlow, type Edge, type Node } from '@wasmflow-rs/vue';
import { markRaw, shallowRef } from 'vue';
import OperatorNode from './OperatorNode.vue';
import ResultNode from './ResultNode.vue';
import ValueNode from './ValueNode.vue';

const props = defineProps<{ colorMode?: 'light' | 'dark' }>();

const nodeTypes = {
  value: markRaw(ValueNode),
  operator: markRaw(OperatorNode),
  result: markRaw(ResultNode),
};

const nodes = shallowRef<Node[]>([
  { id: '1', position: { x: 0, y: 0 }, type: 'value', data: { value: 10 } },
  { id: '2', position: { x: 0, y: 120 }, type: 'value', data: { value: 30 } },
  { id: '3', position: { x: 260, y: 50 }, type: 'operator', data: { operator: '+' } },
  { id: '4', position: { x: 520, y: 55 }, type: 'result', data: {} },
]);

const edges = shallowRef<Edge[]>([
  { id: 'e1-3', source: '1', target: '3', animated: true, targetHandle: 'target-a' },
  { id: 'e2-3', source: '2', target: '3', animated: true, targetHandle: 'target-b' },
  { id: 'e3-4', source: '3', target: '4', animated: true },
]);
</script>

<template>
  <div class="flow-fill">
    <VueFlow
      v-model:nodes="nodes"
      v-model:edges="edges"
      :node-types="nodeTypes"
      :color-mode="props.colorMode"
      fit-view-on-init
    >
      <Background />
    </VueFlow>
  </div>
</template>
