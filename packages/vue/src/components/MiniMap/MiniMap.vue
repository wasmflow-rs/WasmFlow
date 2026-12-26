<script lang="ts" setup>
import {
  getConnectedEdges,
  parsePixelValue,
  WasmMinimap,
  type Rect,
  type Viewport,
} from '@wasmflow-rs/system';
import { computed, onMounted, onUnmounted, provide, shallowRef, toRaw, useAttrs, useSlots, watchEffect } from 'vue';
import { storeToRefs, useVueFlow, useVueFlowStore } from '../../composables';
import type { InternalNode } from '../../types';
import { getBoundsOfRects, getNodeDimensions, isNumeric } from '../../utils/system-helpers';
import Panel from '../Panel/Panel.vue';
import MiniMapNode from './MiniMapNode.vue';
import { MiniMapSlotsKey, type MiniMapEmits, type MiniMapNodeFunc, type MiniMapProps, type ShapeRendering } from './types';

const props = withDefaults(defineProps<MiniMapProps>(), {
  nodeBorderRadius: 5,
  position: 'bottom-right',
  maskBorderRadius: 0,
  pannable: false,
  zoomable: false,
  inversePan: false,
  zoomStep: 1,
  offsetScale: 5,
});

const emit = defineEmits<MiniMapEmits>();
const slots = useSlots();
const attrs = useAttrs() as Record<string, any>;

provide(MiniMapSlotsKey, slots);

const defaultWidth = 200;
const defaultHeight = 150;

const { id, engine, viewport, emits, getNodesBounds, setViewport } = useVueFlow();
const store = useVueFlowStore();
const { edges, nodes, dimensions, ariaLabelConfig } = storeToRefs(store);

const el = shallowRef<SVGSVGElement | null>(null);
let minimapInstance: WasmMinimap | null = null;

const resolvedAriaLabel = computed(() =>
  props.ariaLabel === null ? null : (props.ariaLabel ?? ariaLabelConfig.value['minimap.ariaLabel']),
);

const elementWidth = computed(() => props.width ?? parsePixelValue(attrs.style?.width, defaultWidth));
const elementHeight = computed(() => props.height ?? parsePixelValue(attrs.style?.height, defaultHeight));

const shapeRendering: ShapeRendering =
  typeof window === 'undefined' || !!(window as any).chrome ? 'crispEdges' : 'geometricPrecision';

const getAttrFunction = (attr: string | MiniMapNodeFunc | undefined): MiniMapNodeFunc =>
  typeof attr === 'function' ? attr : () => attr;

const nodeColorFunc = computed(() => getAttrFunction(props.nodeColor));
const nodeStrokeColorFunc = computed(() => getAttrFunction(props.nodeStrokeColor));
const nodeClassNameFunc = computed(() => getAttrFunction(props.nodeClassName));

const minimapNodes = computed(() => Array.from(store.nodeLookup.values()));

const bb = computed<Rect>((prev) => {
  const next = getNodesBounds(nodes.value.filter((node) => !node.hidden).map((n) => n.id));
  if (prev && prev.x === next.x && prev.y === next.y && prev.width === next.width && prev.height === next.height) {
    return prev;
  }
  return next;
});

const viewBB = computed(() => ({
  x: -viewport.value.x / (viewport.value.zoom || 1),
  y: -viewport.value.y / (viewport.value.zoom || 1),
  width: dimensions.value.width / (viewport.value.zoom || 1),
  height: dimensions.value.height / (viewport.value.zoom || 1),
}));

const boundingRect = computed(() =>
  nodes.value.length ? getBoundsOfRects(bb.value, viewBB.value) : viewBB.value,
);

const viewScale = computed(() => {
  const scaledWidth = boundingRect.value.width / (elementWidth.value || 1);
  const scaledHeight = boundingRect.value.height / (elementHeight.value || 1);
  return Math.max(scaledWidth, scaledHeight);
});

const viewBox = computed(() => {
  const viewWidth = viewScale.value * elementWidth.value;
  const viewHeight = viewScale.value * elementHeight.value;
  const offset = props.offsetScale * viewScale.value;

  return {
    offset,
    x: boundingRect.value.x - (viewWidth - boundingRect.value.width) / 2 - offset,
    y: boundingRect.value.y - (viewHeight - boundingRect.value.height) / 2 - offset,
    width: viewWidth + offset * 2,
    height: viewHeight + offset * 2,
  };
});

const minimapStyle = computed(() => ({
  '--xy-minimap-background-color-props': props.bgColor,
  '--xy-minimap-mask-background-color-props': props.maskColor,
  '--xy-minimap-mask-stroke-color-props': props.maskStrokeColor,
  '--xy-minimap-mask-stroke-width-props':
    typeof props.maskStrokeWidth === 'number' ? props.maskStrokeWidth * viewScale.value : undefined,
  '--xy-minimap-node-background-color-props': typeof props.nodeColor === 'string' ? props.nodeColor : undefined,
  '--xy-minimap-node-stroke-color-props':
    typeof props.nodeStrokeColor === 'string' ? props.nodeStrokeColor : undefined,
  '--xy-minimap-node-stroke-width-props': props.nodeStrokeWidth,
}));

const d = computed(() => {
  if (!isNumeric(viewBox.value.x) || !isNumeric(viewBox.value.y)) {
    return '';
  }
  const r = props.maskBorderRadius;
  return `
    M${viewBox.value.x - viewBox.value.offset},${viewBox.value.y - viewBox.value.offset}
    h${viewBox.value.width + viewBox.value.offset * 2}
    v${viewBox.value.height + viewBox.value.offset * 2}
    h${-viewBox.value.width - viewBox.value.offset * 2}z
    M${viewBB.value.x + r},${viewBB.value.y}
    h${viewBB.value.width - 2 * r}
    a${r},${r} 0 0 1 ${r},${r}
    v${viewBB.value.height - 2 * r}
    a${r},${r} 0 0 1 -${r},${r}
    h${-(viewBB.value.width - 2 * r)}
    a${r},${r} 0 0 1 -${r},-${r}
    v${-(viewBB.value.height - 2 * r)}
    a${r},${r} 0 0 1 ${r},-${r}z`;
});

const updateMinimap = () => {
  minimapInstance?.update({
    pannable: props.pannable,
    zoomable: props.zoomable,
    inversePan: props.inversePan,
    zoomStep: props.zoomStep,
    getViewScale: () => viewScale.value,
    onViewportChange: (nextVp: Viewport) => {
      void setViewport(nextVp);
    },
  });
};

onMounted(() => {
  if (el.value) {
    minimapInstance = new WasmMinimap(el.value, toRaw(engine));
    updateMinimap();
  }
});

watchEffect(updateMinimap);

onUnmounted(() => {
  minimapInstance?.destroy();
  minimapInstance = null;
});

function onSvgClick(event: MouseEvent) {
  const rect = el.value?.getBoundingClientRect();
  const x = rect ? viewBox.value.x + (event.clientX - rect.left) * viewScale.value : 0;
  const y = rect ? viewBox.value.y + (event.clientY - rect.top) * viewScale.value : 0;
  emit('click', { event, position: { x, y } });
}

function makeParam(event: MouseEvent, node: InternalNode) {
  return {
    event,
    node: node.internals.userNode,
    connectedEdges: getConnectedEdges([node as any], edges.value as any) as any[],
  };
}

function onNodeClick(event: MouseEvent, node: InternalNode) {
  const param = makeParam(event, node);
  emits.miniMapNodeClick.trigger(param);
  emit('nodeClick', param);
}

function onNodeDblClick(event: MouseEvent, node: InternalNode) {
  const param = makeParam(event, node);
  emits.miniMapNodeDoubleClick.trigger(param);
  emit('nodeDblclick', param);
}

function onNodeMouseEnter(event: MouseEvent, node: InternalNode) {
  const param = makeParam(event, node);
  emits.miniMapNodeMouseEnter.trigger(param);
  emit('nodeMouseenter', param);
}

function onNodeMouseMove(event: MouseEvent, node: InternalNode) {
  const param = makeParam(event, node);
  emits.miniMapNodeMouseMove.trigger(param);
  emit('nodeMousemove', param);
}

function onNodeMouseLeave(event: MouseEvent, node: InternalNode) {
  const param = makeParam(event, node);
  emits.miniMapNodeMouseLeave.trigger(param);
  emit('nodeMouseleave', param);
}
</script>

<script lang="ts">
export default {
  name: 'MiniMap',
};
</script>

<template>
  <Panel :class="{ pannable, zoomable }" :style="minimapStyle" :position="position" class="wasm-flow__minimap">
    <svg
      ref="el"
      :width="elementWidth"
      :height="elementHeight"
      :viewBox="[viewBox.x, viewBox.y, viewBox.width, viewBox.height].join(' ')"
      :aria-labelledby="resolvedAriaLabel ? `wasm-flow__minimap-${id}` : undefined"
      role="img"
      class="wasm-flow__minimap-svg"
      @click="onSvgClick"
    >
      <title v-if="resolvedAriaLabel" :id="`wasm-flow__minimap-${id}`">{{ resolvedAriaLabel }}</title>
      <MiniMapNode
        v-for="node of minimapNodes"
        :id="node.id"
        :key="node.id"
        :position="node.internals.positionAbsolute"
        :dimensions="getNodeDimensions(node)"
        :selected="node.selected"
        :dragging="node.dragging"
        :style="typeof node.style === 'function' ? node.style(node.internals.userNode) : node.style"
        :class="nodeClassNameFunc(node)"
        :color="nodeColorFunc(node)"
        :border-radius="nodeBorderRadius"
        :stroke-color="nodeStrokeColorFunc(node)"
        :stroke-width="nodeStrokeWidth"
        :shape-rendering="shapeRendering"
        :type="node.type"
        :hidden="node.hidden"
        @click="onNodeClick($event, node)"
        @dblclick="onNodeDblClick($event, node)"
        @mouseenter="onNodeMouseEnter($event, node)"
        @mousemove="onNodeMouseMove($event, node)"
        @mouseleave="onNodeMouseLeave($event, node)"
      />
      <path :d="d" class="wasm-flow__minimap-mask" fill-rule="evenodd" pointer-events="none" />
    </svg>
  </Panel>
</template>
