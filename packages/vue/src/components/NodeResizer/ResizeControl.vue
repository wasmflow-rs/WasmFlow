<script lang="ts" setup>
import { ResizeControlVariant, WasmResizer } from '@wasmflow-rs/system';
import { computed, onUnmounted, shallowRef, toRaw, watchEffect } from 'vue';
import { storeToRefs, useNodeId, useVueFlow, useVueFlowStore } from '../../composables';
import type { NodeResizerEmits, ResizeControlProps } from './types';
import { DefaultPositions, StylingProperty } from './utils';

const props = withDefaults(defineProps<ResizeControlProps>(), {
  variant: ResizeControlVariant.Handle,
  minWidth: 10,
  minHeight: 10,
  maxWidth: Number.MAX_VALUE,
  maxHeight: Number.MAX_VALUE,
  keepAspectRatio: false,
  autoScale: true,
});

const emits = defineEmits<NodeResizerEmits>();

const { engine, viewport, emitNodeChanges } = useVueFlow();
const { paneRef, noDragClassName } = storeToRefs(useVueFlowStore());
const resizeControlRef = shallowRef<HTMLDivElement | null>(null);
const contextNodeId = useNodeId();

const nodeId = computed(() => (typeof props.nodeId === 'string' ? props.nodeId : contextNodeId || undefined));
const variantValue = computed(() => props.variant as ResizeControlVariant);
const controlPosition = computed(() => props.position ?? DefaultPositions[variantValue.value]);
const positionClassNames = computed(() => controlPosition.value.split('-'));
const controlStyle = computed(() => (props.color ? { [StylingProperty[variantValue.value]]: props.color } : {}));

let resizer: WasmResizer | null = null;

watchEffect((onCleanup) => {
  const el = resizeControlRef.value;
  const nid = nodeId.value;
  if (!el || !nid) {
    return;
  }

  resizer = new WasmResizer(el, toRaw(engine));
  resizer.update({
    nodeId: nid,
    controlPosition: controlPosition.value,
    minWidth: props.minWidth,
    maxWidth: props.maxWidth,
    minHeight: props.minHeight,
    maxHeight: props.maxHeight,
    keepAspectRatio: Boolean(props.keepAspectRatio),
    resizeDirection: props.resizeDirection,
    getPaneElement: () => paneRef.value,
    onChanges: (changes) => emitNodeChanges(changes as any),
    shouldResize: props.shouldResize,
    onResizeStart: (event, params) => emits('resizeStart', { event, params }),
    onResize: (event, params) => emits('resize', { event, params }),
    onResizeEnd: (event, params) => emits('resizeEnd', { event, params }),
  });

  onCleanup(() => {
    resizer?.destroy();
    resizer = null;
  });
});

onUnmounted(() => {
  resizer?.destroy();
  resizer = null;
});
</script>

<script lang="ts">
export default {
  name: 'ResizeControl',
};
</script>

<template>
  <div
    ref="resizeControlRef"
    class="wasm-flow__resize-control"
    :class="[...positionClassNames, variant, noDragClassName]"
    :style="{
      ...controlStyle,
      scale: variant === ResizeControlVariant.Handle && autoScale ? `${Math.max(1 / (viewport.zoom || 1), 1)}` : undefined,
    }"
  >
    <slot />
  </div>
</template>
