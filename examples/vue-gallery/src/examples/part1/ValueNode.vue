<script lang="ts" setup>
import { Handle, Position, useVueFlow, type NodeProps } from '@wasmflow-rs/vue';

defineOptions({ inheritAttrs: false });

const props = defineProps<NodeProps>();
const { updateNodeData } = useVueFlow();

function onInput(event: Event) {
  const num = Number((event.target as HTMLInputElement).value);
  updateNodeData(props.id, { value: Number.isFinite(num) ? num : 0 });
}
</script>

<template>
  <div class="math-node">
    <div class="math-node-title">Value {{ props.id }}</div>
    <input
      class="math-input nodrag"
      type="number"
      :value="Number(props.data?.value ?? 0)"
      @input="onInput"
    />
  </div>
  <Handle type="source" :position="Position.Right" :is-connectable="props.isConnectable" />
</template>
