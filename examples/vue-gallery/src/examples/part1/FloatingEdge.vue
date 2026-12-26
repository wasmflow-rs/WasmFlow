<script lang="ts" setup>
import { getBezierPath, useInternalNode, type EdgeProps } from '@wasmflow-rs/vue';
import { computed } from 'vue';
import { getEdgeParams } from './floatingUtils';

defineOptions({ inheritAttrs: false });

const props = defineProps<EdgeProps>();
const sourceNode = useInternalNode(() => props.source);
const targetNode = useInternalNode(() => props.target);

const path = computed(() => {
  if (!sourceNode.value || !targetNode.value) return '';
  const { sx, sy, tx, ty, sourcePos, targetPos } = getEdgeParams(sourceNode.value, targetNode.value);
  return getBezierPath({
    sourceX: sx,
    sourceY: sy,
    sourcePosition: sourcePos,
    targetX: tx,
    targetY: ty,
    targetPosition: targetPos,
  })[0];
});
</script>

<template>
  <path
    v-if="path"
    :id="props.id"
    class="wasm-flow__edge-path"
    :d="path"
    :marker-end="props.markerEnd"
    :marker-start="props.markerStart"
    :style="props.style"
  />
</template>
