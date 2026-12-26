<script lang="ts" setup>
import { createMarkerIds, MarkerType } from '@wasmflow-rs/system';
import { computed } from 'vue';
import { storeToRefs, useVueFlowStore } from '../../composables';

const { id, edges, defaultEdgeOptions, defaultMarkerColor } = storeToRefs(useVueFlowStore());

const markers = computed(() =>
  createMarkerIds(edges.value as any, {
    id: id.value,
    defaultColor: defaultMarkerColor?.value,
    defaultMarkerStart: defaultEdgeOptions?.value?.markerStart,
    defaultMarkerEnd: defaultEdgeOptions?.value?.markerEnd,
  }),
);
</script>

<script lang="ts">
export default {
  name: 'MarkerDefinitions',
};
</script>

<template>
  <svg v-if="markers.length" class="wasm-flow__marker" aria-hidden="true">
    <defs>
      <marker
        v-for="marker of markers"
        :id="marker.id"
        :key="marker.id"
        class="wasm-flow__arrowhead"
        viewBox="-10 -10 20 20"
        refX="0"
        refY="0"
        :markerWidth="marker.width ?? 12.5"
        :markerHeight="marker.height ?? 12.5"
        :markerUnits="marker.markerUnits ?? 'strokeWidth'"
        :orient="marker.orient ?? 'auto-start-reverse'"
      >
        <polyline
          v-if="marker.type === MarkerType.ArrowClosed"
          class="arrowclosed"
          :style="{
            stroke: marker.color ?? undefined,
            fill: marker.color ?? undefined,
            strokeWidth: marker.strokeWidth ?? 1,
          }"
          stroke-linecap="round"
          stroke-linejoin="round"
          points="-5,-4 0,0 -5,4 -5,-4"
        />
        <polyline
          v-else
          :style="{
            stroke: marker.color ?? undefined,
            strokeWidth: marker.strokeWidth ?? 1,
          }"
          stroke-linecap="round"
          stroke-linejoin="round"
          fill="none"
          points="-5,-4 0,0 -5,4"
        />
      </marker>
    </defs>
  </svg>
</template>
