<script lang="ts" setup>
defineProps<{
  label?: string;
  disabled?: boolean;
}>();
</script>

<script lang="ts">
export default {
  name: 'ControlButton',
};
</script>

<template>
  <button
    type="button"
    class="wasm-flow__controls-button"
    :aria-label="label"
    :title="label"
    :disabled="disabled"
  >
    <slot />
  </button>
</template>
