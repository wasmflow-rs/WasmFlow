<script lang="ts" setup>
import {
  getBezierPath,
  Position,
  useVueFlow,
  useVueFlowStore,
  type ConnectionLineProps,
  type HandleBounds,
  type InternalNode,
} from '@wasmflow-rs/vue';
import { computed, onUnmounted, reactive, ref, watch } from 'vue';

defineOptions({ inheritAttrs: false });

const props = defineProps<Partial<ConnectionLineProps>>();
const { getNodes, getInternalNode, onConnectEnd, addEdges } = useVueFlow();
const store = useVueFlowStore();

const MIN_DISTANCE = 90;
const SNAP_DISTANCE = 60;
const HIGHLIGHT_COLOR = '#f59e0b';
const SNAP_COLOR = '#10b981';

const closest = reactive<{
  node: InternalNode | null;
  handle: HandleBounds | null;
}>({ node: null, handle: null });

const canSnap = ref(false);

watch(
  () => [props.toX, props.toY],
  () => {
    const toX = props.toX ?? 0;
    const toY = props.toY ?? 0;
    const fromNodeId = store.connection.inProgress ? store.connection.fromHandle.nodeId : null;

    let bestDist = Number.MAX_VALUE;
    let bestNode: InternalNode | null = null;
    for (const n of getNodes.value) {
      if (n.id === fromNodeId) continue;
      const internal = getInternalNode(n.id);
      if (!internal) continue;
      const cx = internal.internals.positionAbsolute.x + (internal.measured?.width ?? 100) / 2;
      const cy = internal.internals.positionAbsolute.y + (internal.measured?.height ?? 40) / 2;
      const d = Math.hypot(toX - cx, toY - cy);
      if (d < bestDist && d < MIN_DISTANCE) {
        bestDist = d;
        bestNode = internal;
      }
    }

    if (!bestNode) {
      closest.node = null;
      closest.handle = null;
      canSnap.value = false;
      return;
    }

    canSnap.value = bestDist < SNAP_DISTANCE;
    const fromType = store.connection.inProgress ? store.connection.fromHandle.type : 'source';
    const targetType = fromType === 'source' ? 'target' : 'source';
    const handles = bestNode.internals.handleBounds?.[targetType] ?? [];
    let bestHandle: HandleBounds | null = null;
    let bestHandleDist = Number.MAX_VALUE;
    for (const h of handles) {
      const absX = bestNode.internals.positionAbsolute.x + h.x + h.width / 2;
      const absY = bestNode.internals.positionAbsolute.y + h.y + h.height / 2;
      const d = Math.hypot(absX - toX, absY - toY);
      if (d < bestHandleDist) {
        bestHandleDist = d;
        bestHandle = { ...h, x: absX, y: absY };
      }
    }
    closest.node = bestNode;
    closest.handle = bestHandle;
  },
);

const off = onConnectEnd(() => {
  if (canSnap.value && store.connection.inProgress && closest.node && closest.handle) {
    const start = store.connection.fromHandle;
    addEdges([
      {
        source: start.nodeId,
        sourceHandle: start.id ?? null,
        target: closest.node.id,
        targetHandle: closest.handle.id ?? null,
      },
    ]);
  }
});

onUnmounted(() => off.off());

const path = computed(
  () =>
    getBezierPath({
      sourceX: props.fromX ?? 0,
      sourceY: props.fromY ?? 0,
      sourcePosition: props.fromPosition ?? Position.Bottom,
      targetX: canSnap.value && closest.handle ? closest.handle.x : (props.toX ?? 0),
      targetY: canSnap.value && closest.handle ? closest.handle.y : (props.toY ?? 0),
      targetPosition: closest.handle?.position ?? Position.Top,
    })[0],
);

const strokeColor = computed(() => {
  if (canSnap.value) return SNAP_COLOR;
  if (closest.node) return HIGHLIGHT_COLOR;
  return '#111827';
});
</script>

<template>
  <g>
    <path :d="path" fill="none" :stroke="strokeColor" :stroke-width="2" />
    <circle
      :cx="canSnap && closest.handle ? closest.handle.x : (props.toX ?? 0)"
      :cy="canSnap && closest.handle ? closest.handle.y : (props.toY ?? 0)"
      fill="#fff"
      :stroke="strokeColor"
      :r="4.5"
      :stroke-width="2"
    />
  </g>
</template>
