<script lang="ts" setup>
import { WasmPanZoom, type Connection, type FinalConnectionState, type HandleType, type Viewport } from '@wasmflow-rs/system';
import { computed, getCurrentInstance, markRaw, onMounted, onUnmounted, shallowRef, toRaw, watch, watchEffect } from 'vue';
import A11yDescriptions from '../../components/A11y/A11yDescriptions.vue';
import Attribution from '../../components/Attribution/Attribution.vue';
import ConnectionLine from '../../components/ConnectionLine/ConnectionLine.vue';
import NodesSelection from '../../components/NodesSelection/NodesSelection.vue';
import UserSelection from '../../components/UserSelection/UserSelection.vue';
import { useCreateVueFlow } from '../../composables/useCreateVueFlow';
import { useKeyPress } from '../../composables/useKeyPress';
import { injectFlowContext, VueFlow as VueFlowKey, VueFlowStateKey } from '../../context';
import type {
  Edge,
  EdgeMouseEvent,
  MouseTouchEvent,
  Node,
  NodeDragEvent,
  NodeMouseEvent,
  OnSelectionChangeParams,
  VueFlowInstance,
  VueFlowProps,
} from '../../types';
import EdgeRenderer from '../EdgeRenderer/EdgeRenderer.vue';
import NodeRenderer from '../NodeRenderer/NodeRenderer.vue';
import Pane from '../Pane/Pane.vue';
import ViewportContainer from '../Viewport/Viewport.vue';

const props = withDefaults(defineProps<VueFlowProps>(), {
  nodesDraggable: undefined,
  nodesConnectable: undefined,
  nodesFocusable: undefined,
  edgesFocusable: undefined,
  edgesReconnectable: undefined,
  elementsSelectable: undefined,
  selectNodesOnDrag: undefined,
  elevateNodesOnSelect: undefined,
  elevateEdgesOnSelect: undefined,
  onlyRenderVisibleElements: undefined,
  autoPanOnConnect: undefined,
  autoPanOnNodeDrag: undefined,
  snapToGrid: undefined,
  connectOnClick: undefined,
  panOnDrag: undefined,
  panOnScroll: undefined,
  preventScrolling: undefined,
  zoomOnScroll: undefined,
  zoomOnPinch: undefined,
  zoomOnDoubleClick: undefined,
  selectionOnDrag: undefined,
  disableKeyboardA11y: undefined,
  fitViewOnInit: undefined,
  fitView: undefined,
  debug: undefined,
  autoConnect: undefined,
  applyDefault: undefined,
});

const emit = defineEmits<{
  'update:nodes': [nodes: Node[]];
  'update:edges': [edges: Edge[]];
  'update:viewport': [viewport: Viewport];
  nodesChange: [changes: any];
  edgesChange: [changes: any];
  connect: [connection: Connection];
  connectStart: [payload: { event?: MouseTouchEvent; nodeId: string | null; handleId: string | null; handleType: HandleType | null }];
  connectEnd: [payload: { event?: MouseTouchEvent; connectionState: FinalConnectionState<any> }];
  clickConnectStart: [payload: { event?: MouseTouchEvent; nodeId: string | null; handleId: string | null; handleType: HandleType | null }];
  clickConnectEnd: [payload: { event?: MouseTouchEvent; connectionState: FinalConnectionState<any> }];
  reconnect: [payload: { oldEdge: Edge; newConnection: Connection }];
  reconnectStart: [payload: { event: MouseTouchEvent; edge: Edge; handleType: HandleType }];
  reconnectEnd: [payload: { event: MouseTouchEvent; edge: Edge; handleType: HandleType; connectionState: FinalConnectionState<any> }];
  nodeClick: [payload: NodeMouseEvent];
  nodeDoubleClick: [payload: NodeMouseEvent];
  nodeMouseEnter: [payload: NodeMouseEvent];
  nodeMouseMove: [payload: NodeMouseEvent];
  nodeMouseLeave: [payload: NodeMouseEvent];
  nodeContextMenu: [payload: NodeMouseEvent];
  nodeDragStart: [payload: NodeDragEvent];
  nodeDrag: [payload: NodeDragEvent];
  nodeDragStop: [payload: NodeDragEvent];
  selectionDragStart: [payload: { event: MouseTouchEvent; nodes: Node[] }];
  selectionDrag: [payload: { event: MouseTouchEvent; nodes: Node[] }];
  selectionDragStop: [payload: { event: MouseTouchEvent; nodes: Node[] }];
  edgeClick: [payload: EdgeMouseEvent];
  edgeDoubleClick: [payload: EdgeMouseEvent];
  edgeMouseEnter: [payload: EdgeMouseEvent];
  edgeMouseMove: [payload: EdgeMouseEvent];
  edgeMouseLeave: [payload: EdgeMouseEvent];
  edgeContextMenu: [payload: EdgeMouseEvent];
  paneClick: [event: MouseEvent];
  paneContextMenu: [event: MouseEvent];
  paneScroll: [event: WheelEvent];
  paneMouseEnter: [event: MouseEvent];
  paneMouseMove: [event: MouseEvent];
  paneMouseLeave: [event: MouseEvent];
  moveStart: [payload: { event: MouseEvent | TouchEvent | WheelEvent | null; flowTransform: Viewport }];
  move: [payload: { event: MouseEvent | TouchEvent | WheelEvent | null; flowTransform: Viewport }];
  moveEnd: [payload: { event: MouseEvent | TouchEvent | WheelEvent | null; flowTransform: Viewport }];
  viewportChange: [viewport: Viewport];
  selectionStart: [event: MouseEvent];
  selectionEnd: [event: MouseEvent];
  selectionContextMenu: [payload: { event: MouseEvent; nodes: Node[] }];
  selectionChange: [payload: OnSelectionChangeParams];
  nodesDelete: [nodes: Node[]];
  edgesDelete: [edges: Edge[]];
  delete: [payload: { nodes: Node[]; edges: Edge[] }];
  nodesInitialized: [nodes: any[]];
  init: [instance: VueFlowInstance];
  error: [error: Error];
}>();

const existingInstance = injectFlowContext(VueFlowKey);
const existingState = injectFlowContext(VueFlowStateKey);
const created = existingInstance && existingState ? null : useCreateVueFlow(props);
const instance = existingInstance ?? created!.instance;
const store = existingState ?? created!.state;

const self = getCurrentInstance();
const vnodeProps = self?.vnode.props ?? {};
store.hasControlledNodes = Boolean(vnodeProps['onUpdate:nodes']);
store.hasControlledEdges = Boolean(vnodeProps['onUpdate:edges']);

const rootRef = shallowRef<HTMLDivElement | null>(null);
let resizeObserver: ResizeObserver | null = null;

// Sync controlled props cleanly into the store
const syncOptionProps = () => {
  const patch: Partial<VueFlowProps> = {};
  const keys: (keyof VueFlowProps)[] = [
    'minZoom', 'maxZoom', 'translateExtent', 'nodeExtent', 'nodeOrigin',
    'snapToGrid', 'snapGrid', 'nodesDraggable', 'nodesConnectable',
    'nodesFocusable', 'edgesFocusable', 'edgesReconnectable', 'elementsSelectable',
    'selectNodesOnDrag', 'elevateNodesOnSelect', 'elevateEdgesOnSelect', 'zIndexMode',
    'onlyRenderVisibleElements', 'autoPanOnConnect', 'autoPanOnNodeDrag', 'autoPanSpeed',
    'nodeDragThreshold', 'paneDragThreshold', 'paneClickDistance', 'connectionRadius',
    'connectionDragThreshold', 'connectionMode', 'connectionLineType', 'connectionLineStyle',
    'connectionLineComponent', 'connectOnClick', 'reconnectRadius', 'panOnDrag', 'panOnScroll',
    'panOnScrollMode', 'panOnScrollSpeed', 'preventScrolling', 'zoomOnScroll', 'zoomOnPinch',
    'zoomOnDoubleClick', 'selectionOnDrag', 'selectionMode', 'selectionKeyCode',
    'multiSelectionKeyCode', 'deleteKeyCode', 'zoomActivationKeyCode', 'panActivationKeyCode',
    'disableKeyboardA11y', 'noDragClassName', 'noWheelClassName', 'noPanClassName',
    'ariaLabelConfig', 'colorMode', 'defaultEdgeOptions', 'defaultMarkerColor',
    'isValidConnection', 'onBeforeDelete', 'fitViewOptions', 'fitViewOnInit', 'fitView',
    'nodeTypes', 'edgeTypes', 'debug', 'proOptions', 'autoConnect', 'applyDefault',
  ];
  for (const key of keys) {
    if (props[key] !== undefined) {
      (patch as any)[key] = props[key];
    }
  }
  if (Object.keys(patch).length) {
    instance.setState(patch);
  }
};

if (existingInstance) {
  syncOptionProps();
  if (props.nodes !== undefined) {
    instance.setNodes(props.nodes);
  } else if (props.defaultNodes?.length && store.nodes.length === 0) {
    instance.setNodes(props.defaultNodes);
  }
  if (props.edges !== undefined) {
    instance.setEdges(props.edges);
  } else if (props.defaultEdges?.length && store.edges.length === 0) {
    instance.setEdges(props.defaultEdges);
  }
  if (props.viewport) {
    instance.syncViewport(props.viewport);
  }
}

watch(
  () => props.nodes,
  (next) => {
    if (next !== undefined && next !== store.nodes) {
      instance.setNodes(next);
    }
  },
);

watch(
  () => props.edges,
  (next) => {
    if (next !== undefined && next !== store.edges) {
      instance.setEdges(next);
    }
  },
);

watch(
  () => props.viewport,
  (next) => {
    if (next) {
      instance.syncViewport(next);
    }
  },
);

watch(
  () => [
    props.minZoom, props.maxZoom, props.translateExtent, props.nodeExtent, props.nodeOrigin,
    props.snapToGrid, props.snapGrid, props.nodesDraggable, props.nodesConnectable,
    props.nodesFocusable, props.edgesFocusable, props.edgesReconnectable, props.elementsSelectable,
    props.selectNodesOnDrag, props.elevateNodesOnSelect, props.elevateEdgesOnSelect,
    props.zIndexMode, props.onlyRenderVisibleElements, props.autoPanOnConnect, props.autoPanOnNodeDrag,
    props.autoPanSpeed, props.nodeDragThreshold, props.paneDragThreshold, props.paneClickDistance,
    props.connectionRadius, props.connectionDragThreshold, props.connectionMode, props.connectionLineType,
    props.connectionLineStyle, props.connectionLineComponent, props.connectOnClick, props.reconnectRadius,
    props.panOnDrag, props.panOnScroll, props.panOnScrollMode, props.panOnScrollSpeed,
    props.preventScrolling, props.zoomOnScroll, props.zoomOnPinch, props.zoomOnDoubleClick,
    props.selectionOnDrag, props.selectionMode, props.selectionKeyCode, props.multiSelectionKeyCode,
    props.deleteKeyCode, props.zoomActivationKeyCode, props.panActivationKeyCode, props.disableKeyboardA11y,
    props.noDragClassName, props.noWheelClassName, props.noPanClassName, props.ariaLabelConfig,
    props.colorMode, props.defaultEdgeOptions, props.defaultMarkerColor, props.isValidConnection,
    props.onBeforeDelete, props.fitViewOptions, props.fitViewOnInit, props.fitView,
    props.nodeTypes, props.edgeTypes, props.debug, props.proOptions, props.autoConnect, props.applyDefault,
  ],
  syncOptionProps,
);

// Keyboard bindings (pure native DOM via useKeyPress)
const multiSelectionKeyPressed = useKeyPress(() => store.multiSelectionKeyCode);
const selectionKeyPressed = useKeyPress(() => store.selectionKeyCode);
const deleteKeyPressed = useKeyPress(() => store.deleteKeyCode);
const zoomActivationKeyPressed = useKeyPress(() => store.zoomActivationKeyCode);
const panActivationKeyPressed = useKeyPress(() => store.panActivationKeyCode);

watch(
  multiSelectionKeyPressed,
  (val) => {
    store.multiSelectionActive = val;
  },
  { flush: 'sync' },
);
watch(
  zoomActivationKeyPressed,
  (val) => {
    store.zoomActivationKeyPressed = val;
  },
  { flush: 'sync' },
);
watch(
  panActivationKeyPressed,
  (val) => {
    store.panActivationKeyPressed = val;
  },
  { flush: 'sync' },
);
watch(
  deleteKeyPressed,
  (pressed) => {
    if (!pressed) return;
    const selNodes = store.nodes.filter((n) => n.selected);
    const selEdges = store.edges.filter((e) => e.selected);
    if (selNodes.length || selEdges.length) {
      void instance.deleteElements({ nodes: selNodes, edges: selEdges });
    }
  },
  { flush: 'sync' },
);

// Mirror instance emits to Vue component emits
const unsubs: Array<{ off: () => void }> = [];
const bridge = <K extends keyof typeof instance.emits>(key: K, handler: (param: any) => void) => {
  unsubs.push(instance.emits[key].on(handler));
};

bridge('nodesChange', (changeset) => {
  if (store.hasControlledNodes && store.applyDefault) {
    emit('update:nodes', changeset.applyTo(store.nodes));
  }
  emit('nodesChange', changeset);
});
bridge('edgesChange', (changeset) => {
  if (store.hasControlledEdges && store.applyDefault) {
    emit('update:edges', changeset.applyTo(store.edges));
  }
  emit('edgesChange', changeset);
});
bridge('connect', (c) => {
  if (store.autoConnect) {
    instance.addEdges(c);
  }
  emit('connect', c);
});
bridge('connectStart', (p) => emit('connectStart', p));
bridge('connectEnd', (p) => emit('connectEnd', p));
bridge('clickConnectStart', (p) => emit('clickConnectStart', p));
bridge('clickConnectEnd', (p) => emit('clickConnectEnd', p));
if (vnodeProps['onReconnect']) {
  bridge('reconnect', (p) => emit('reconnect', p));
}
if (vnodeProps['onReconnectStart']) {
  bridge('reconnectStart', (p) => emit('reconnectStart', p));
}
if (vnodeProps['onReconnectEnd']) {
  bridge('reconnectEnd', (p) => emit('reconnectEnd', p));
}
bridge('nodeClick', (p) => emit('nodeClick', p));
bridge('nodeDoubleClick', (p) => emit('nodeDoubleClick', p));
bridge('nodeMouseEnter', (p) => emit('nodeMouseEnter', p));
bridge('nodeMouseMove', (p) => emit('nodeMouseMove', p));
bridge('nodeMouseLeave', (p) => emit('nodeMouseLeave', p));
bridge('nodeContextMenu', (p) => emit('nodeContextMenu', p));
bridge('nodeDragStart', (p) => emit('nodeDragStart', p));
bridge('nodeDrag', (p) => emit('nodeDrag', p));
bridge('nodeDragStop', (p) => emit('nodeDragStop', p));
bridge('selectionDragStart', (p) => emit('selectionDragStart', p));
bridge('selectionDrag', (p) => emit('selectionDrag', p));
bridge('selectionDragStop', (p) => emit('selectionDragStop', p));
bridge('edgeClick', (p) => emit('edgeClick', p));
bridge('edgeDoubleClick', (p) => emit('edgeDoubleClick', p));
bridge('edgeMouseEnter', (p) => emit('edgeMouseEnter', p));
bridge('edgeMouseMove', (p) => emit('edgeMouseMove', p));
bridge('edgeMouseLeave', (p) => emit('edgeMouseLeave', p));
bridge('edgeContextMenu', (p) => emit('edgeContextMenu', p));
bridge('paneClick', (e) => emit('paneClick', e));
bridge('paneContextMenu', (e) => emit('paneContextMenu', e));
bridge('paneScroll', (e) => emit('paneScroll', e));
bridge('paneMouseEnter', (e) => emit('paneMouseEnter', e));
bridge('paneMouseMove', (e) => emit('paneMouseMove', e));
bridge('paneMouseLeave', (e) => emit('paneMouseLeave', e));
bridge('moveStart', (p) => emit('moveStart', p));
bridge('move', (p) => emit('move', p));
bridge('moveEnd', (p) => emit('moveEnd', p));
bridge('viewportChange', (vp) => {
  emit('update:viewport', vp);
  emit('viewportChange', vp);
});
bridge('selectionStart', (e) => emit('selectionStart', e));
bridge('selectionEnd', (e) => emit('selectionEnd', e));
bridge('selectionContextMenu', (p) => emit('selectionContextMenu', p));
bridge('selectionChange', (p) => emit('selectionChange', p));
bridge('nodesDelete', (n) => emit('nodesDelete', n));
bridge('edgesDelete', (e) => emit('edgesDelete', e));
bridge('delete', (p) => emit('delete', p));
bridge('nodesInitialized', (n) => emit('nodesInitialized', n));
bridge('error', (e) => emit('error', e));

const updatePanZoom = () => {
  store.panZoom?.update({
    noWheelClassName: store.noWheelClassName,
    noPanClassName: store.noPanClassName,
    userSelectionActive: store.userSelectionActive,
    panOnScroll: store.panOnScroll,
    panOnDrag: store.panOnDrag,
    panOnScrollMode: store.panOnScrollMode,
    panOnScrollSpeed: store.panOnScrollSpeed,
    preventScrolling: store.preventScrolling,
    zoomOnPinch: store.zoomOnPinch,
    zoomOnScroll: store.zoomOnScroll,
    zoomOnDoubleClick: store.zoomOnDoubleClick,
    panActivationKeyPressed: store.panActivationKeyPressed,
    zoomActivationKeyPressed: store.zoomActivationKeyPressed,
    connectionInProgress: store.connection.inProgress,
    paneDragThreshold: store.paneDragThreshold,
    lib: 'wasm',
    onViewportChange: (vp) => {
      store.viewport = { ...vp };
      store.transform = [vp.x, vp.y, vp.zoom];
      if (store.onlyRenderVisibleElements) {
        instance.refreshVisibility();
      }
      instance.emits.viewportChange.trigger(vp);
    },
    onDraggingChange: (dragging) => {
      store.paneDragging = dragging;
    },
    onPanZoomStart: (event, vp) => instance.emits.moveStart.trigger({ event, flowTransform: vp }),
    onPanZoom: (event, vp) => instance.emits.move.trigger({ event, flowTransform: vp }),
    onPanZoomEnd: (event, vp) => instance.emits.moveEnd.trigger({ event, flowTransform: vp }),
    onPaneContextMenu: (event) => instance.emits.paneContextMenu.trigger(event),
  });
};

watchEffect(updatePanZoom);

onMounted(() => {
  const el = rootRef.value;
  if (!el) return;
  store.vueFlowRef = el;

  const rect = el.getBoundingClientRect();
  store.dimensions = { width: rect.width, height: rect.height };
  toRaw(instance.engine).setViewportSize(rect.width, rect.height);
  if (store.onlyRenderVisibleElements) {
    instance.refreshVisibility();
  }

  if (typeof ResizeObserver !== 'undefined') {
    resizeObserver = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry) return;
      const w = entry.contentRect.width;
      const h = entry.contentRect.height;
      store.dimensions = { width: w, height: h };
      toRaw(instance.engine).setViewportSize(w, h);
      if (store.onlyRenderVisibleElements) {
        instance.refreshVisibility();
      }
    });
    resizeObserver.observe(el);
  }

  const paneTarget = store.paneRef ?? el;
  const pz = markRaw(new WasmPanZoom(paneTarget, toRaw(instance.engine)));
  store.panZoom = pz;
  updatePanZoom();

  if (store.fitViewOnInit && !store.fitViewDone && store.nodesInitialized) {
    store.fitViewDone = true;
    void instance.fitView(store.fitViewOptions);
  }

  store.initialized = true;
  instance.emits.init.trigger(instance);
  emit('init', instance);
});

onUnmounted(() => {
  for (const u of unsubs) {
    u.off();
  }
  resizeObserver?.disconnect();
  resizeObserver = null;
  store.panZoom?.destroy();
  store.panZoom = null;
  store.vueFlowRef = null;
  store.paneRef = null;
  store.viewportRef = null;
});

const resolvedColorMode = computed<'light' | 'dark'>(() => {
  if (store.colorMode === 'system') {
    if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
      return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    }
    return 'light';
  }
  return store.colorMode;
});

defineExpose({
  instance,
  store,
});
</script>

<script lang="ts">
export default {
  name: 'VueFlow',
};
</script>

<template>
  <div
    ref="rootRef"
    :data-id="store.id"
    class="wasm-flow"
    :class="resolvedColorMode"
    style="width: 100%; height: 100%; overflow: hidden; position: relative"
  >
    <div class="wasm-flow__renderer wasm-flow__container">
      <Pane :selection-key-pressed="selectionKeyPressed">
        <ViewportContainer>
          <EdgeRenderer />
          <ConnectionLine />
          <NodeRenderer />
        </ViewportContainer>
        <UserSelection />
        <NodesSelection />
      </Pane>
    </div>
    <slot />
    <A11yDescriptions />
    <Attribution v-if="!store.hideAttribution" />
  </div>
</template>
