<script lang="ts" setup>
import { storeToRefs, useVueFlowStore } from '../../composables';

const { viewportRef, transform } = storeToRefs(useVueFlowStore());
</script>

<script lang="ts">
export default {
  name: 'Viewport',
};
</script>

<template>
  <div
    ref="viewportRef"
    class="wasm-flow__viewport wasm-flow__container"
    :style="{
      transform: `translate(${transform[0]}px, ${transform[1]}px) scale(${transform[2]})`,
    }"
  >
    <slot />
  </div>
</template>
