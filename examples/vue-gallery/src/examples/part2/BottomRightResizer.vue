<script lang="ts" setup>
import { Handle, NodeResizeControl, Position, type NodeProps } from '@wasmflow-rs/vue';

defineOptions({ inheritAttrs: false });

const props = defineProps<NodeProps>();
</script>

<template>
  <NodeResizeControl :min-width="120" :min-height="40" position="bottom-right" resize-direction="horizontal" color="#2563eb" />
  <Handle type="target" :position="Position.Left" />
  <div style="padding: 10px">{{ String(props.data?.label ?? props.id) }}</div>
  <Handle type="source" :position="Position.Right" />
</template>
