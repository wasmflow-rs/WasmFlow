<script lang="ts" setup>
import { Handle, Position, useNodeConnections, useNodesData, type NodeProps } from '@wasmflow-rs/vue';
import { computed } from 'vue';

defineOptions({ inheritAttrs: false });

const props = defineProps<NodeProps>();

const resultConns = useNodeConnections({ id: () => props.id, handleType: 'target' });
const operatorId = computed(() => resultConns.value[0]?.source ?? '');
const operatorNode = useNodesData(() => operatorId.value);

const opConnsA = useNodeConnections({ id: () => operatorId.value, handleType: 'target', handleId: 'target-a' });
const opConnsB = useNodeConnections({ id: () => operatorId.value, handleType: 'target', handleId: 'target-b' });

const nodeA = useNodesData(() => opConnsA.value[0]?.source ?? '');
const nodeB = useNodesData(() => opConnsB.value[0]?.source ?? '');

const output = computed(() => {
  const a = Number(nodeA.value?.data?.value ?? 0);
  const b = Number(nodeB.value?.data?.value ?? 0);
  const op = String(operatorNode.value?.data?.operator ?? '+');
  if (op === '+') return a + b;
  if (op === '-') return a - b;
  if (op === '*') return a * b;
  if (op === '/') return b === 0 ? '∞' : Number((a / b).toFixed(3));
  return 0;
});
</script>

<template>
  <Handle type="target" :position="Position.Left" />
  <div class="math-node" style="min-width: 120px; text-align: center">
    <div class="math-node-title">Result</div>
    <div style="font-size: 20px; font-weight: 700; color: var(--accent)">{{ output }}</div>
  </div>
</template>
