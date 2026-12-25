<script lang="ts" setup>
import { computed } from 'vue';
import EdgeWrapper from '../../components/Edges/EdgeWrapper';
import { storeToRefs, useVueFlowStore } from '../../composables';
import MarkerDefinitions from './MarkerDefinitions.vue';

const { visibleEdgeIds, edgeGeometries } = storeToRefs(useVueFlowStore());

const sortedEdgeIds = computed(() => {
  const ids = visibleEdgeIds.value;
  return [...ids].sort((a, b) => (edgeGeometries.value.get(a)?.zIndex ?? 0) - (edgeGeometries.value.get(b)?.zIndex ?? 0));
});
</script>

<script lang="ts">
export default {
  name: 'EdgeRenderer',
};
</script>

<template>
  <div class="wasm-flow__edges">
    <MarkerDefinitions />
    <svg class="wasm-flow__edges-svg wasm-flow__container">
      <EdgeWrapper v-for="edgeId of sortedEdgeIds" :key="edgeId" :id="edgeId" />
    </svg>
  </div>
</template>
