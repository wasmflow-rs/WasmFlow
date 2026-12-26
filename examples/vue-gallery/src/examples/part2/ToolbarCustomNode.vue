<script lang="ts" setup>
import { Handle, NodeToolbar, Position, type NodeProps } from '@wasmflow-rs/vue';

defineOptions({ inheritAttrs: false });

const props = defineProps<NodeProps>();
</script>

<template>
  <NodeToolbar
    :is-visible="props.data?.toolbarVisible === true ? true : undefined"
    :position="(props.data?.toolbarPosition as Position) ?? Position.Top"
  >
    <div class="toolbar-pill">
      <button type="button" class="btn" style="padding: 2px 6px; font-size: 11px">delete</button>
      <button type="button" class="btn" style="padding: 2px 6px; font-size: 11px">copy</button>
      <button type="button" class="btn" style="padding: 2px 6px; font-size: 11px">expand</button>
    </div>
  </NodeToolbar>
  <div style="padding: 10px 16px">{{ String(props.data?.label ?? props.id) }}</div>
  <Handle type="target" :position="Position.Left" />
  <Handle type="source" :position="Position.Right" />
</template>
