<script lang="ts" setup>
import { getEventPosition, SelectionMode, type SelectionRect } from '@wasmflow-rs/system';
import { computed, shallowRef } from 'vue';
import { storeToRefs, useVueFlow, useVueFlowStore } from '../../composables';
import { getNodesInside } from '../../utils/system-helpers';

const props = defineProps<{
  selectionKeyPressed: boolean;
}>();

const store = useVueFlowStore();
const { emits, unselectNodesAndEdges, emitNodeChanges, emitEdgeChanges } = (() => {
  const inst = useVueFlow();
  return {
    emits: inst.emits,
    emitNodeChanges: inst.emitNodeChanges,
    emitEdgeChanges: inst.emitEdgeChanges,
    unselectNodesAndEdges: () => inst.removeSelectedElements(),
  };
})();

const {
  paneRef,
  panOnDrag,
  panOnScroll,
  paneDragging,
  selectionOnDrag,
  selectionMode,
  elementsSelectable,
  userSelectionActive,
  userSelectionRect,
  transform,
  nodeLookup,
  nodes,
  edges,
} = storeToRefs(store);

const startPos = shallowRef<{ x: number; y: number } | null>(null);
const isSelecting = computed(() => props.selectionKeyPressed || selectionOnDrag.value);

function onClick(event: MouseEvent) {
  if (event.target !== paneRef.value) {
    return;
  }
  unselectNodesAndEdges();
  emits.paneClick.trigger(event);
}

function onContextMenu(event: MouseEvent) {
  if (event.target !== paneRef.value) {
    return;
  }
  emits.paneContextMenu.trigger(event);
}

function onWheel(event: WheelEvent) {
  emits.paneScroll.trigger(event);
}

function onMouseEnter(event: MouseEvent) {
  emits.paneMouseEnter.trigger(event);
}

function onMouseMove(event: MouseEvent) {
  emits.paneMouseMove.trigger(event);
}

function onMouseLeave(event: MouseEvent) {
  emits.paneMouseLeave.trigger(event);
}

function onPointerDown(event: PointerEvent) {
  if (!isSelecting.value || !elementsSelectable.value || event.button !== 0 || event.target !== paneRef.value) {
    return;
  }
  const rect = paneRef.value?.getBoundingClientRect();
  if (!rect) {
    return;
  }
  event.stopImmediatePropagation();
  const pos = getEventPosition(event, rect);
  startPos.value = pos;
  userSelectionActive.value = true;
  userSelectionRect.value = { x: pos.x, y: pos.y, width: 0, height: 0, startX: pos.x, startY: pos.y };
  emits.selectionStart.trigger(event);

  const onMove = (moveEvt: PointerEvent) => {
    if (!startPos.value || !paneRef.value) return;
    const current = getEventPosition(moveEvt, paneRef.value.getBoundingClientRect());
    const selRect: SelectionRect = {
      x: Math.min(startPos.value.x, current.x),
      y: Math.min(startPos.value.y, current.y),
      width: Math.abs(current.x - startPos.value.x),
      height: Math.abs(current.y - startPos.value.y),
      startX: startPos.value.x,
      startY: startPos.value.y,
    };
    userSelectionRect.value = selRect;

    const inside = getNodesInside(
      nodeLookup.value,
      selRect,
      transform.value,
      selectionMode.value === SelectionMode.Partial,
      true,
    );
    const insideIds = new Set(inside.map((n) => n.id));
    const nodeChanges = nodes.value
      .filter((n) => Boolean(n.selected) !== insideIds.has(n.id))
      .map((n) => ({ id: n.id, type: 'select' as const, selected: insideIds.has(n.id) }));
    if (nodeChanges.length) {
      emitNodeChanges(nodeChanges);
    }
    const edgeChanges = edges.value
      .filter((e) => {
        const shouldSelect = insideIds.has(e.source) && insideIds.has(e.target);
        return Boolean(e.selected) !== shouldSelect;
      })
      .map((e) => ({ id: e.id, type: 'select' as const, selected: insideIds.has(e.source) && insideIds.has(e.target) }));
    if (edgeChanges.length) {
      emitEdgeChanges(edgeChanges);
    }
  };

  const onUp = (upEvt: PointerEvent) => {
    document.removeEventListener('pointermove', onMove);
    document.removeEventListener('pointerup', onUp);
    document.removeEventListener('pointercancel', onUp);
    const hadSelection = Boolean(userSelectionRect.value && (userSelectionRect.value.width > 0 || userSelectionRect.value.height > 0));
    startPos.value = null;
    userSelectionRect.value = null;
    userSelectionActive.value = false;
    store.nodesSelectionActive = hadSelection && nodes.value.some((n) => n.selected);
    emits.selectionEnd.trigger(upEvt);
  };

  document.addEventListener('pointermove', onMove);
  document.addEventListener('pointerup', onUp);
  document.addEventListener('pointercancel', onUp);
}
</script>

<script lang="ts">
export default {
  name: 'Pane',
};
</script>

<template>
  <div
    ref="paneRef"
    class="wasm-flow__pane wasm-flow__container"
    :class="{
      draggable: Boolean(panOnDrag) || panOnScroll,
      dragging: paneDragging,
      selection: isSelecting,
    }"
    @click="onClick"
    @contextmenu="onContextMenu"
    @wheel="onWheel"
    @mouseenter="onMouseEnter"
    @mousemove="onMouseMove"
    @mouseleave="onMouseLeave"
    @pointerdown="onPointerDown"
  >
    <slot />
  </div>
</template>
