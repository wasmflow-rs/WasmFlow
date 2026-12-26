<script lang="ts" setup>
import { getBezierPath, Position, type ConnectionLineProps } from '@wasmflow-rs/vue';
import { computed } from 'vue';

defineOptions({ inheritAttrs: false });

const props = defineProps<Partial<ConnectionLineProps>>();

const path = computed(() =>
  getBezierPath({
    sourceX: props.fromX ?? 0,
    sourceY: props.fromY ?? 0,
    sourcePosition: props.fromPosition ?? Position.Bottom,
    targetX: props.toX ?? 0,
    targetY: props.toY ?? 0,
    targetPosition: props.toPosition ?? Position.Top,
  })[0],
);
</script>

<template>
  <g>
    <path fill="none" stroke="#222" :stroke-width="1.5" class="animated" :d="path" />
    <circle :cx="props.toX ?? 0" :cy="props.toY ?? 0" fill="#fff" :r="3" stroke="#222" :stroke-width="1.5" />
  </g>
</template>
