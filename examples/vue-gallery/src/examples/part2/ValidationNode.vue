<script lang="ts" setup>
import { Handle, Position, type Connection, type Edge, type NodeProps } from '@wasmflow-rs/vue';

defineOptions({ inheritAttrs: false });

const props = defineProps<NodeProps>();

function checkValid(connection: Edge | Connection) {
  return props.id !== 'A' && connection.target === 'B';
}
</script>

<template>
  <Handle type="target" :position="Position.Left" :is-valid-connection="checkValid" />
  <div style="padding: 8px 16px; background: var(--surface); color: var(--text); border: 1px solid var(--border); border-radius: 6px; font-size: 12px; font-weight: 600">
    {{ props.id }} {{ props.id === 'B' ? '(valid target)' : '(blocked)' }}
  </div>
</template>
