<script lang="ts" setup>
import {
  ConnectionLineType,
  getBezierPath,
  getConnectionStatus,
  getSmoothStepPath,
  getStraightPath,
  Position,
} from '@wasmflow-rs/system';
import { computed } from 'vue';
import { storeToRefs, useVueFlowStore } from '../../composables';
import { getSimpleBezierPath } from '../Edges/SimpleBezierEdge';

const {
  connection,
  connectionLineType,
  connectionLineStyle,
  connectionLineComponent,
  transform,
} = storeToRefs(useVueFlowStore());

const status = computed(() => (connection.value.inProgress ? getConnectionStatus(connection.value.isValid) : null));

const coords = computed(() => {
  const c = connection.value;
  if (!c.inProgress) {
    return null;
  }
  const [tx, ty, zoom] = transform.value;
  const invZoom = zoom === 0 ? 1 : 1 / zoom;
  const fromX = c.from.x;
  const fromY = c.from.y;
  const toX = c.toHandle ? c.to.x : (c.to.x - tx) * invZoom;
  const toY = c.toHandle ? c.to.y : (c.to.y - ty) * invZoom;
  return {
    fromX,
    fromY,
    toX,
    toY,
    fromPosition: c.fromPosition ?? Position.Bottom,
    toPosition: c.toPosition ?? Position.Top,
  };
});

const path = computed(() => {
  const c = coords.value;
  if (!c) {
    return '';
  }
  switch (connectionLineType.value) {
    case ConnectionLineType.Straight:
      return getStraightPath({
        sourceX: c.fromX,
        sourceY: c.fromY,
        targetX: c.toX,
        targetY: c.toY,
      })[0];
    case ConnectionLineType.Step:
      return getSmoothStepPath({
        sourceX: c.fromX,
        sourceY: c.fromY,
        sourcePosition: c.fromPosition,
        targetX: c.toX,
        targetY: c.toY,
        targetPosition: c.toPosition,
        borderRadius: 0,
      })[0];
    case ConnectionLineType.SmoothStep:
      return getSmoothStepPath({
        sourceX: c.fromX,
        sourceY: c.fromY,
        sourcePosition: c.fromPosition,
        targetX: c.toX,
        targetY: c.toY,
        targetPosition: c.toPosition,
      })[0];
    case ConnectionLineType.SimpleBezier:
      return getSimpleBezierPath({
        sourceX: c.fromX,
        sourceY: c.fromY,
        sourcePosition: c.fromPosition,
        targetX: c.toX,
        targetY: c.toY,
        targetPosition: c.toPosition,
      })[0];
    case ConnectionLineType.Bezier:
    default:
      return getBezierPath({
        sourceX: c.fromX,
        sourceY: c.fromY,
        sourcePosition: c.fromPosition,
        targetX: c.toX,
        targetY: c.toY,
        targetPosition: c.toPosition,
      })[0];
  }
});
</script>

<script lang="ts">
export default {
  name: 'ConnectionLine',
};
</script>

<template>
  <svg
    v-if="connection.inProgress && coords"
    class="wasm-flow__connectionline wasm-flow__container"
  >
    <g class="wasm-flow__connection" :class="status">
      <component
        :is="connectionLineComponent"
        v-if="connectionLineComponent"
        :connection-line-style="connectionLineStyle"
        :connection-line-type="connectionLineType"
        :connection-status="status"
        :from-handle="connection.fromHandle"
        :from-node="connection.fromNode"
        :from-position="coords.fromPosition"
        :from-x="coords.fromX"
        :from-y="coords.fromY"
        :pointer="connection.pointer"
        :to-handle="connection.toHandle"
        :to-node="connection.toNode"
        :to-position="coords.toPosition"
        :to-x="coords.toX"
        :to-y="coords.toY"
      />
      <path
        v-else
        :d="path"
        :style="connectionLineStyle"
        class="wasm-flow__connection-path"
        :class="status"
      />
    </g>
  </svg>
</template>
