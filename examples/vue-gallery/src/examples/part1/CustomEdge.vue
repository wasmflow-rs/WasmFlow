<script lang="ts" setup>
import { BaseEdge, EdgeLabelRenderer, getBezierPath, useVueFlow, type EdgeProps } from '@wasmflow-rs/vue';
import { computed } from 'vue';

defineOptions({ inheritAttrs: false });

const props = defineProps<EdgeProps>();
const { removeEdges } = useVueFlow();

const pathData = computed(() =>
  getBezierPath({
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
      class="nodrag nopan"
      :style="{
        position: 'absolute',
        transform: `translate(-50%, -50%) translate(${pathData[1]}px, ${pathData[2]}px)`,
        pointerEvents: 'all',
      }"
    >
      <button type="button" class="edge-delete-btn" title="Remove edge" @click="removeEdges([props.id])">
        ×
      </button>
    </div>
  </EdgeLabelRenderer>
</template>
