<script lang="ts" setup>
import { Handle, NodeResizer, Position, type NodeProps } from '@wasmflow-rs/vue';

defineOptions({ inheritAttrs: false });

const props = defineProps<NodeProps>();
</script>

<template>
  <NodeResizer color="#ff0071" :is-visible="props.selected" :min-width="100" :min-height="40" />
  <Handle type="target" :position="Position.Left" />
  <div style="padding: 10px">{{ String(props.data?.label ?? props.id) }}</div>
  <Handle type="source" :position="Position.Right" />
</template>
