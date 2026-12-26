<script lang="ts" setup>
import { Handle, Position, type NodeProps } from '@wasmflow-rs/vue';

defineOptions({ inheritAttrs: false });

const props = defineProps<NodeProps>();
</script>

<template>
  <div style="padding: 8px 14px; min-width: 72px; text-align: center; background: var(--surface); color: var(--text); border: 1px solid var(--border); border-radius: 6px; font-size: 12px">
    {{ props.id }}
  </div>
  <Handle id="top" type="source" :position="Position.Top" />
  <Handle id="right" type="source" :position="Position.Right" />
  <Handle id="bottom" type="source" :position="Position.Bottom" />
  <Handle id="left" type="source" :position="Position.Left" />
</template>
