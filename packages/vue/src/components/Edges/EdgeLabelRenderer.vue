<script lang="ts" setup>
import { storeToRefs, useVueFlowStore } from '../../composables';

const { viewportRef } = storeToRefs(useVueFlowStore());
</script>

<script lang="ts">
export default {
  name: 'EdgeLabelRenderer',
};
</script>

<template>
  <Teleport v-if="viewportRef" :to="viewportRef">
    <div class="wasm-flow__edgelabel-renderer">
      <slot />
    </div>
  </Teleport>
</template>
