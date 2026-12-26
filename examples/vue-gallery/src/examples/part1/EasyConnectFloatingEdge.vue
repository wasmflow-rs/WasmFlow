<script lang="ts" setup>
import { getStraightPath, useInternalNode, type EdgeProps } from '@wasmflow-rs/vue';
import { computed } from 'vue';
import { getEdgeParams } from './floatingUtils';

defineOptions({ inheritAttrs: false });

const props = defineProps<EdgeProps>();

const sourceNode = useInternalNode(() => props.source);
const targetNode = useInternalNode(() => props.target);

const path = computed(() => {
  if (!sourceNode.value || !targetNode.value) return '';
  const { sx, sy, tx, ty } = getEdgeParams(sourceNode.value, targetNode.value);
  return getStraightPath({ sourceX: sx, sourceY: sy, targetX: tx, targetY: ty })[0];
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
