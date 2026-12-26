<script lang="ts" setup>
import { BaseEdge, EdgeLabelRenderer, getBezierPath, type EdgeProps } from '@wasmflow-rs/vue';
import { computed } from 'vue';

defineOptions({ inheritAttrs: false });

const props = defineProps<EdgeProps>();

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
  <BaseEdge
    :id="props.id"
    :path="pathData[0]"
    :style="{ stroke: String(props.data?.color ?? '#999'), strokeWidth: 2 }"
  />
  <EdgeLabelRenderer>
    <div
      class="toolbar-pill"
      :style="{
        position: 'absolute',
        transform: `translate(-50%, -50%) translate(${pathData[1]}px, ${pathData[2]}px)`,
        pointerEvents: 'none',
        color: String(props.data?.color ?? '#111'),
        fontWeight: 700,
      }"
    >
      {{ String(props.data?.text ?? 0) }}
    </div>
  </EdgeLabelRenderer>
</template>
