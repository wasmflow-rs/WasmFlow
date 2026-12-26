<script lang="ts" setup>
import { BaseEdge, getSmoothStepPath, type EdgeProps } from '@wasmflow-rs/vue';
import { computed } from 'vue';

defineOptions({ inheritAttrs: false });

const props = defineProps<EdgeProps>();

const path = computed(
  () =>
    getSmoothStepPath({
      sourceX: props.sourceX,
      sourceY: props.sourceY,
      sourcePosition: props.sourcePosition,
      targetX: props.targetX,
      targetY: props.targetY,
      targetPosition: props.targetPosition,
    })[0],
);
</script>

<template>
  <BaseEdge :id="props.id" :path="path" :style="props.style" :marker-end="props.markerEnd" />
</template>
