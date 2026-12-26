<script lang="ts" setup>
import { BaseEdge, EdgeLabelRenderer, getSmoothStepPath, type EdgeProps } from '@wasmflow-rs/vue';
import { computed } from 'vue';

defineOptions({ inheritAttrs: false });

const props = defineProps<EdgeProps>();

const pathData = computed(() =>
  getSmoothStepPath({
    sourceX: props.sourceX,
    sourceY: props.sourceY,
    sourcePosition: props.sourcePosition,
    targetX: props.targetX,
    targetY: props.targetY,
    targetPosition: props.targetPosition,
  }),
);
</script>

<template>
  <BaseEdge :id="props.id" :path="pathData[0]" :marker-end="props.markerEnd" :style="props.style" />
  <EdgeLabelRenderer>
    <div
      class="toolbar-pill nodrag nopan"
      :style="{
        position: 'absolute',
        transform: `translate(-50%, -50%) translate(${pathData[1]}px, ${pathData[2]}px)`,
        pointerEvents: 'all',
      }"
    >
      {{ String(props.data?.text ?? 'custom edge 2') }}
    </div>
  </EdgeLabelRenderer>
</template>
