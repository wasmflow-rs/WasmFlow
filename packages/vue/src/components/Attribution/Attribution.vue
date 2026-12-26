<script lang="ts" setup>
import type { PanelPosition } from '@wasmflow-rs/system';
import Panel from '../Panel/Panel.vue';

withDefaults(
  defineProps<{
    position?: PanelPosition;
  }>(),
  {
    position: 'bottom-right',
  },
);
</script>

<script lang="ts">
export default {
  name: 'Attribution',
};
</script>

<template>
  <Panel :position="position" class="wasm-flow__attribution">
    <a href="https://github.com/xyflow/xyflow" target="_blank" rel="noopener noreferrer" aria-label="WasmFlow attribution">
      WasmFlow
    </a>
  </Panel>
</template>
