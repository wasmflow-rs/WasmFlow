<script lang="ts" setup>
import {
  ConnectionMode,
  getConnectedEdges,
  isClickAfterConnectionDrag,
  Position,
  type NodeConnection,
} from '@wasmflow-rs/system';
import { computed, getCurrentInstance, onMounted, watch } from 'vue';
import { useHandle, useInternalNode, useNodeId, useVueFlow, useVueFlowStore } from '../../composables';
import { handleKey, useConnectionSignals } from '../../composables/useConnectionSignals';
import type { HandleProps } from '../../types';
import { areConnectionMapsEqual, getConnectionLookupKey, handleConnectionChange, isDef, nodeHasDimensions } from '../../utils/system-helpers';

const props = withDefaults(defineProps<HandleProps>(), {
  position: Position.Top,
  isConnectable: undefined,
  isConnectableStart: true,
  isConnectableEnd: true,
  id: null,
});

const emit = defineEmits<{
  connect: [connections: NodeConnection[]];
  disconnect: [connections: NodeConnection[]];
}>();

const type = computed(() => props.type ?? 'source');
const handleId = computed(() => props.id ?? null);
const isValidConnection = computed(() => props.isValidConnection ?? null);

const { id: flowId, updateNodeInternals } = useVueFlow();
const store = useVueFlowStore();
const nodeId = useNodeId() ?? '';
const connectionSignals = useConnectionSignals(store);
const selfKey = computed(() => handleKey(nodeId, handleId.value, type.value));
const internalNode = useInternalNode();
const connectedEdges = computed(() =>
  internalNode.value ? (getConnectedEdges([internalNode.value as any], store.edges as any) as any[]) : [],
);

const instance = getCurrentInstance();
let prevConnections: Map<string, NodeConnection> | null = null;

const { handlePointerDown, handleClick } = useHandle({
  nodeId,
  handleId,
  isValidConnection,
  type,
});

const isHandleConnectable = computed(() => {
  if (typeof props.isConnectable === 'string' && props.isConnectable === 'single') {
    return !connectedEdges.value.some((edge) => {
      const id = type.value === 'source' ? edge.sourceHandle : edge.targetHandle;
      if (edge[type.value] !== nodeId) {
        return false;
      }
      return id ? id === handleId.value : true;
    });
  }

  if (typeof props.isConnectable === 'number') {
    return (
      connectedEdges.value.filter((edge) => {
        const id = type.value === 'source' ? edge.sourceHandle : edge.targetHandle;
        if (edge[type.value] !== nodeId) {
          return false;
        }
        return id ? id === handleId.value : true;
      }).length < props.isConnectable
    );
  }

  if (typeof props.isConnectable === 'function') {
    return internalNode.value ? props.isConnectable(internalNode.value, connectedEdges.value) : false;
  }

  return isDef(props.isConnectable) ? props.isConnectable : store.nodesConnectable;
});

const connectionClasses = computed<Record<string, boolean>>((prev) => {
  const fromHandle = connectionSignals.from.value;
  const clickFromHandle = connectionSignals.clickFrom.value;
  const handleType = type.value;
  const connectable = isHandleConnectable.value;

  const connectionInProcess = fromHandle !== null;
  const clickConnectionInProcess = clickFromHandle !== null;
  const isPossibleEndHandle =
    store.connectionMode === ConnectionMode.Strict
      ? fromHandle?.type !== handleType
      : nodeId !== fromHandle?.nodeId || handleId.value !== fromHandle?.id;
  const connectingto = connectionSignals.toKey.value === selfKey.value;
  const isClickConnectSource =
    clickFromHandle?.nodeId === nodeId &&
    clickFromHandle?.id === handleId.value &&
    clickFromHandle?.type === handleType;

  const next = {
    connectable,
    connecting: isClickConnectSource,
    connectablestart: props.isConnectableStart,
    connectableend: props.isConnectableEnd,
    connectingfrom:
      fromHandle?.nodeId === nodeId &&
      fromHandle?.id === handleId.value &&
      fromHandle?.type === handleType,
    connectingto,
    valid: connectingto && connectionSignals.isValid.value,
    connectionindicator:
      connectable &&
      (!connectionInProcess || isPossibleEndHandle) &&
      (connectionInProcess || clickConnectionInProcess
        ? props.isConnectableEnd || isClickConnectSource
        : props.isConnectableStart),
  };

  if (
    prev &&
    prev.connectable === next.connectable &&
    prev.connecting === next.connecting &&
    prev.connectablestart === next.connectablestart &&
    prev.connectableend === next.connectableend &&
    prev.connectingfrom === next.connectingfrom &&
    prev.connectingto === next.connectingto &&
    prev.valid === next.valid &&
    prev.connectionindicator === next.connectionindicator
  ) {
    return prev;
  }

  return next;
});

watch(
  () => store.edges,
  () => {
    if (!instance?.vnode.props?.onConnect && !instance?.vnode.props?.onDisconnect) {
      return;
    }

    const connections = store.connectionLookup.get(getConnectionLookupKey(nodeId, type.value, handleId.value));
    if (prevConnections && !areConnectionMapsEqual(connections, prevConnections)) {
      const nextConnections = connections ?? new Map<string, NodeConnection>();
      handleConnectionChange(prevConnections, nextConnections, (diff) => emit('disconnect', diff));
      handleConnectionChange(nextConnections, prevConnections, (diff) => emit('connect', diff));
    }
    prevConnections = new Map(connections);
  },
  { immediate: true },
);

onMounted(() => {
  const node = internalNode.value;
  if (node && nodeHasDimensions(node) && !node.internals.handleBounds?.[type.value]?.some((b) => b.id === handleId.value)) {
    updateNodeInternals(nodeId);
  }
});

function onPointerDown(event: MouseEvent | TouchEvent) {
  const isMouseTriggered = typeof MouseEvent !== 'undefined' && event instanceof MouseEvent;
  if (
    isHandleConnectable.value &&
    props.isConnectableStart &&
    ((isMouseTriggered && event.button === 0) || !isMouseTriggered)
  ) {
    handlePointerDown(event);
  }
}

function onClick(event: MouseEvent) {
  if (event.currentTarget && isClickAfterConnectionDrag(event.currentTarget as Element)) {
    return;
  }
  if (!nodeId || (!store.connectionClickStartHandle && !props.isConnectableStart)) {
    return;
  }
  if (isHandleConnectable.value) {
    handleClick(event);
  }
}

defineExpose({
  handleClick,
  handlePointerDown,
  onClick,
  onPointerDown,
});
</script>

<script lang="ts">
export default {
  name: 'Handle',
};
</script>

<template>
  <div
    :data-id="`${flowId}-${nodeId}-${handleId}-${type}`"
    :data-handleid="handleId"
    :data-nodeid="nodeId"
    :data-handlepos="position"
    :aria-label="store.ariaLabelConfig['handle.ariaLabel']"
    class="wasm-flow__handle"
    :class="[
      `wasm-flow__handle-${position}`,
      handleId && `wasm-flow__handle-${handleId}`,
      store.noDragClassName,
      store.noPanClassName,
      type,
      connectionClasses,
    ]"
    @mousedown="onPointerDown"
    @touchstart.passive="onPointerDown"
    @click="onClick"
  >
    <slot :id="handleId" />
  </div>
</template>
