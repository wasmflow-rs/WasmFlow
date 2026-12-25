<script lang="ts" setup>
import { storeToRefs, useVueFlowStore } from '../../composables';

const { userSelectionRect } = storeToRefs(useVueFlowStore());
</script>

<script lang="ts">
export default {
  name: 'UserSelection',
};
</script>

<template>
  <div
    v-if="userSelectionRect"
    class="wasm-flow__selection wasm-flow__container"
    :style="{
      width: `${userSelectionRect.width}px`,
      height: `${userSelectionRect.height}px`,
      transform: `translate(${userSelectionRect.x}px, ${userSelectionRect.y}px)`,
    }"
  />
</template>
