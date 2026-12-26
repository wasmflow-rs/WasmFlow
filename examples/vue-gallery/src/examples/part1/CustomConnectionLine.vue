<script lang="ts" setup>
import type { ConnectionLineProps } from '@wasmflow-rs/vue';

defineOptions({ inheritAttrs: false });

const props = defineProps<Partial<ConnectionLineProps>>();
</script>

<template>
  <g>
    <path
      class="animated"
      fill="none"
      stroke="#ff0073"
      :stroke-width="2"
      :d="`M${props.fromX ?? 0},${props.fromY ?? 0} C ${props.fromX ?? 0} ${props.toY ?? 0} ${props.fromX ?? 0} ${props.toY ?? 0} ${props.toX ?? 0},${props.toY ?? 0}`"
    />
    <circle :cx="props.toX ?? 0" :cy="props.toY ?? 0" fill="#fff" :r="4" stroke="#ff0073" :stroke-width="2" />
  </g>
</template>
