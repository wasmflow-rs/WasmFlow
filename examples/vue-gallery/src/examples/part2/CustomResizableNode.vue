<script lang="ts" setup>
import { Handle, NodeResizeControl, Position, type NodeProps } from '@wasmflow-rs/vue';

defineOptions({ inheritAttrs: false });

const props = defineProps<NodeProps>();
</script>

<template>
  <NodeResizeControl
    style="background: transparent; border: none"
    :min-width="100"
    :min-height="50"
    position="bottom-right"
  >
    <span class="resize-icon-badge" title="Drag to resize">↘</span>
  </NodeResizeControl>
  <Handle type="target" :position="Position.Left" />
  <div style="padding: 10px">{{ String(props.data?.label ?? props.id) }}</div>
  <Handle type="source" :position="Position.Right" />
</template>
