<script lang="ts" setup>
import { Handle, Position, type Connection, type Edge, type NodeProps } from '@wasmflow-rs/vue';

defineOptions({ inheritAttrs: false });

const props = defineProps<NodeProps>();

function checkValid(connection: Edge | Connection) {
  return connection.target === 'B';
}
</script>

<template>
  <div style="padding: 8px 12px; background: var(--surface); color: var(--text); border: 1px solid var(--border); border-radius: 6px; font-size: 12px">
    Only connects to <strong>B</strong>
  </div>
  <Handle type="source" :position="Position.Right" :is-valid-connection="checkValid" />
</template>
