<script lang="ts" setup>
import { getStraightPath, type ConnectionLineProps } from '@wasmflow-rs/vue';
import { computed } from 'vue';

defineOptions({ inheritAttrs: false });

const props = defineProps<Partial<ConnectionLineProps>>();

const path = computed(() =>
  getStraightPath({
    sourceX: props.fromX ?? 0,
    sourceY: props.fromY ?? 0,
    targetX: props.toX ?? 0,
    targetY: props.toY ?? 0,
  })[0],
);
</script>

<template>
  <g>
    <path :d="path" fill="none" stroke="#222" :stroke-width="2" />
    <circle :cx="props.toX ?? 0" :cy="props.toY ?? 0" fill="#fff" :r="3.5" stroke="#222" :stroke-width="1.5" />
  </g>
</template>
