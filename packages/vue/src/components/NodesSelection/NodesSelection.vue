<script lang="ts" setup>
import { getNodesBounds, WasmDrag } from '@wasmflow-rs/system';
import { computed, onUnmounted, shallowRef, toRaw, watchEffect } from 'vue';
import { storeToRefs, useVueFlow, useVueFlowStore } from '../../composables';

const store = useVueFlowStore();
const { engine, emits, panBy, emitNodeChanges } = useVueFlow();
const { nodes, internalNodes, transform, nodeOrigin, paneRef, noDragClassName, nodesSelectionActive } =
  storeToRefs(store);

const selectionRef = shallowRef<HTMLDivElement | null>(null);
let drag: WasmDrag | null = null;

const selectedNodes = computed(() => internalNodes.value.filter((n) => n.selected));

const bounds = computed(() => {
  if (!selectedNodes.value.length) {
    return null;
  }
  return getNodesBounds(
    selectedNodes.value.map((n) => ({
      ...n,
      position: n.internals.positionAbsolute,
    })) as any,
    { nodeOrigin: toRaw(nodeOrigin.value) },
  );
});

watchEffect((onCleanup) => {
  const el = selectionRef.value;
  if (!el) {
    return;
  }
  drag = new WasmDrag(el, toRaw(engine));
  drag.update({
    noDragClassName: noDragClassName.value,
    getPaneElement: () => paneRef.value,
    getMultiSelectionActive: () => store.multiSelectionActive,
    getAutoPanOnNodeDrag: () => store.autoPanOnNodeDrag,
    getAutoPanSpeed: () => store.autoPanSpeed,
    panBy,
    onChanges: (changes, _dragItems, phase, event) => {
      if (changes.length) {
        emitNodeChanges(changes as any);
      }
      const currentSelected = nodes.value.filter((n) => n.selected);
      if (phase === 'start') {
        emits.selectionDragStart.trigger({ event, nodes: currentSelected });
      } else if (phase === 'drag') {
        emits.selectionDrag.trigger({ event, nodes: currentSelected });
      } else {
        emits.selectionDragStop.trigger({ event, nodes: currentSelected });
      }
    },
    onError: (id, message) => emits.error.trigger(new Error(`[${id}] ${message}`) as any),
  });
  onCleanup(() => {
    drag?.destroy();
    drag = null;
  });
});

onUnmounted(() => {
  drag?.destroy();
  drag = null;
});

function onContextMenu(event: MouseEvent) {
  emits.selectionContextMenu.trigger({
    event,
    nodes: nodes.value.filter((n) => n.selected),
  });
}
</script>

<script lang="ts">
export default {
  name: 'NodesSelection',
};
</script>

<template>
  <div
    v-if="nodesSelectionActive && bounds && bounds.width > 0 && bounds.height > 0"
    class="wasm-flow__nodesselection wasm-flow__container"
    :style="{
      transform: `translate(${transform[0]}px, ${transform[1]}px) scale(${transform[2]})`,
    }"
  >
    <div
      ref="selectionRef"
      class="wasm-flow__nodesselection-rect"
      :class="noDragClassName"
      :style="{
        width: `${bounds.width}px`,
        height: `${bounds.height}px`,
        top: `${bounds.y}px`,
        left: `${bounds.x}px`,
      }"
      @contextmenu="onContextMenu"
    />
  </div>
</template>
