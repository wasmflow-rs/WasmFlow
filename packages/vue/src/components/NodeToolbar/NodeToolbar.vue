<script lang="ts" setup>
import { getNodeToolbarTransform, Position } from '@wasmflow-rs/system';
import { computed, type CSSProperties } from 'vue';
import { storeToRefs, useNodeId, useVueFlow, useVueFlowStore } from '../../composables';
import type { InternalNode } from '../../types';
import type { NodeToolbarProps } from './types';

const props = withDefaults(defineProps<NodeToolbarProps>(), {
  position: Position.Top,
  offset: 10,
  align: 'center',
  isVisible: undefined,
});

const contextNodeId = useNodeId();
const { viewport, getSelectedNodes, getInternalNode, getNodesBounds } = useVueFlow();
const { vueFlowRef } = storeToRefs(useVueFlowStore());

const nodes = computed(() => {
  const nodeIds = Array.isArray(props.nodeId) ? props.nodeId : [props.nodeId || contextNodeId || ''];
  return nodeIds.reduce<InternalNode[]>((acc, id) => {
    const node = getInternalNode(id);
    if (node) {
      acc.push(node);
    }
    return acc;
  }, []);
});

const isActive = computed(() =>
  typeof props.isVisible === 'boolean'
    ? props.isVisible
    : nodes.value.length === 1 && Boolean(nodes.value[0].selected) && getSelectedNodes.value.length === 1,
);

const nodeRect = computed(() => getNodesBounds(nodes.value));
const zIndex = computed(() =>
  nodes.value.length ? Math.max(...nodes.value.map((node) => (node.internals.z || 1) + 1)) : 1,
);

const wrapperStyle = computed<CSSProperties>(() => ({
  position: 'absolute',
  transform: getNodeToolbarTransform(nodeRect.value, viewport.value, props.position, props.offset, props.align),
  zIndex: zIndex.value,
}));
</script>

<script lang="ts">
export default {
  name: 'NodeToolbar',
  inheritAttrs: false,
};
</script>

<template>
  <Teleport :to="vueFlowRef" :disabled="!vueFlowRef">
    <div v-if="isActive && nodes.length" v-bind="$attrs" :style="wrapperStyle" class="wasm-flow__node-toolbar">
      <slot />
    </div>
  </Teleport>
</template>
