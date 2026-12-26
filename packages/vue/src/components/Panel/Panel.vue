<script lang="ts" setup>
import type { PanelPosition } from '@wasmflow-rs/system';
import { computed } from 'vue';

const props = withDefaults(
  defineProps<{
    position?: PanelPosition;
    label?: string;
  }>(),
  {
    position: 'top-left',
  },
);

const positionClasses = computed(() => props.position.split('-'));
</script>

<script lang="ts">
export default {
  name: 'Panel',
};
</script>

<template>
  <div class="wasm-flow__panel" :class="positionClasses" :aria-label="label">
    <slot />
  </div>
</template>
