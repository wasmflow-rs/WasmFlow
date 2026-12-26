<script lang="ts" setup>
import { Handle, Position, type NodeProps } from '@wasmflow-rs/vue';

defineOptions({ inheritAttrs: false });

const props = defineProps<NodeProps>();
</script>

<template>
  <Handle type="target" :position="props.targetPosition ?? Position.Left" />
  <div class="process-node" :class="String(props.data?.status ?? 'idle')">
    <span>Step {{ props.id }}</span>
    <span v-if="props.data?.status === 'running'">…</span>
    <span v-else-if="props.data?.status === 'finished'">✓</span>
    <span v-else-if="props.data?.status === 'error'">✕</span>
    <span v-else-if="props.data?.status === 'cancelled'">⊘</span>
  </div>
  <Handle type="source" :position="props.sourcePosition ?? Position.Right" />
</template>
