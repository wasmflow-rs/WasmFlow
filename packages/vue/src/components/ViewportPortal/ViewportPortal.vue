<script lang="ts" setup>
import { storeToRefs, useVueFlowStore } from '../../composables';

const { viewportRef } = storeToRefs(useVueFlowStore());
</script>

<script lang="ts">
export default {
  name: 'ViewportPortal',
};
</script>

<template>
  <Teleport v-if="viewportRef" :to="viewportRef">
    <div class="wasm-flow__viewport-portal">
      <slot />
    </div>
  </Teleport>
</template>
