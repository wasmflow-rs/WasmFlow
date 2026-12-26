<script lang="ts">
  import { untrack } from 'svelte';
  import {
    ConnectionLineType,
    ConnectionMode,
    defaultAriaLabelConfig,
    getHostForElement,
    infiniteExtent,
    PanOnScrollMode,
    SelectionMode,
    WasmPanZoom,
    type SelectionRect,
  } from '@wasmflow-rs/system';
  import A11yDescriptions from '../../components/A11yDescriptions/A11yDescriptions.svelte';
  import Attribution from '../../components/Attribution/Attribution.svelte';
  import ConnectionLine from '../../components/ConnectionLine/ConnectionLine.svelte';
  import EdgeWrapper from '../../components/EdgeWrapper/EdgeWrapper.svelte';
  import KeyHandler from '../../components/KeyHandler/KeyHandler.svelte';
  import NodesSelection from '../../components/NodesSelection/NodesSelection.svelte';
  import NodeWrapper from '../../components/NodeWrapper/NodeWrapper.svelte';
  import UserSelection from '../../components/UserSelection/UserSelection.svelte';
  import { useSvelteFlowStore } from '../../store/index.js';
  import type { Edge, Node } from '../../types/index.js';
  import { mergeStyles } from '../../utils/index.js';
  import MarkerDefinition from '../MarkerDefinition/MarkerDefinition.svelte';
  import type { SvelteFlowProps } from './types.js';

  let {
    id,
    width,
    height,
    nodes = $bindable<Node[]>([]),
    edges = $bindable<Edge[]>([]),
    nodeTypes = {},
    edgeTypes = {},
    selectionKey = 'Shift',
    panActivationKey = 'Space',
    deleteKey = 'Backspace',
    multiSelectionKey,
    zoomActivationKey,
    fitView = false,
    fitViewOptions,
    nodeOrigin = [0, 0],
    nodeDragThreshold = 1,
    paneDragThreshold = 1,
    connectionDragThreshold = 1,
    minZoom = 0.5,
    maxZoom = 2,
    initialViewport,
    viewport = $bindable(),
    connectionRadius = 20,
    connectionMode = ConnectionMode.Strict,
    connectionLineComponent,
    connectionLineStyle,
    connectionLineContainerStyle,
    selectionMode = SelectionMode.Full,
    selectNodesOnDrag = true,
    snapGrid,
    defaultMarkerColor = '#b1b1b7',
    nodesDraggable = true,
    autoPanSpeed = 15,
    autoPanOnNodeFocus = true,
    nodesConnectable = true,
    elementsSelectable = true,
    nodesFocusable = true,
    edgesFocusable = true,
    translateExtent = infiniteExtent,
    nodeExtent = infiniteExtent,
    preventScrolling = true,
    zoomOnScroll = true,
    zoomOnDoubleClick = true,
    zoomOnPinch = true,
    panOnScroll = false,
    panOnScrollSpeed = 0.5,
    panOnScrollMode = PanOnScrollMode.Free,
    panOnDrag = true,
    selectionOnDrag = false,
    onlyRenderVisibleElements = false,
    autoPanOnConnect = true,
    autoPanOnNodeDrag = true,
    autoPanOnSelection = true,
    defaultEdgeOptions,
    colorMode = 'light',
    forceColorMode,
    class: className,
    style,
    connectionLineType = ConnectionLineType.Bezier,
    elevateNodesOnSelect = true,
    elevateEdgesOnSelect = true,
    disableKeyboardA11y = false,
    noDragClass = 'nodrag',
    noWheelClass = 'nowheel',
    noPanClass = 'nopan',
    clickConnect = false,
    attributionPosition = 'bottom-right',
    proOptions,
    isValidConnection,
    onmovestart,
    onmove,
    onmoveend,
    onflowerror,
    ondelete,
    onbeforedelete,
    onbeforeconnect,
    onconnect,
    onconnectstart,
    onconnectend,
    onreconnect,
    onreconnectstart,
    onreconnectend,
    onbeforereconnect,
    onclickconnectstart,
    onclickconnectend,
    oninit,
    onnodeschange,
    onedgeschange,
    onselectionchange,
    onselectiondragstart,
    onselectiondrag,
    onselectiondragstop,
    onselectionstart,
    onselectionend,
    onnodeclick,
    onnodecontextmenu,
    onnodedrag,
    onnodedragstart,
    onnodedragstop,
    onnodepointerenter,
    onnodepointerleave,
    onnodepointermove,
    onselectionclick,
    onselectioncontextmenu,
    onedgeclick,
    onedgecontextmenu,
    onedgepointerenter,
    onedgepointerleave,
    onpaneclick,
    onpanecontextmenu,
    ariaLabelConfig,
    zIndexMode = 'basic',
    children,
  }: SvelteFlowProps = $props();

  const store = useSvelteFlowStore();

  let domEl = $state<HTMLDivElement | null>(null);
  let paneEl = $state<HTMLDivElement | null>(null);
  let panZoomInstance: WasmPanZoom | null = null;
  let resolvedColorMode = $state<'light' | 'dark'>('light');
  let fitViewDone = false;
  let initCalled = false;
  let lastPropNodes: Node[] | null = null;
  let lastStoreNodes: Node[] | null = null;
  let lastPropEdges: Edge[] | null = null;
  let lastStoreEdges: Edge[] | null = null;

  // Color mode resolution (supports forceColorMode and colorMode='system')
  $effect(() => {
    const mode = forceColorMode ?? colorMode;
    if (mode === 'light' || mode === 'dark') {
      resolvedColorMode = mode;
      return;
    }
    if (typeof window === 'undefined' || !window.matchMedia) {
      resolvedColorMode = 'light';
      return;
    }
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const sync = () => {
      resolvedColorMode = mq.matches ? 'dark' : 'light';
    };
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  });

  // Sync scalar options & event handlers into reactive store (one-way: props -> store)
  $effect(() => {
    const snapshot = {
      nodeTypes,
      edgeTypes,
      defaultEdgeOptions,
      defaultMarkerColor,
      minZoom,
      maxZoom,
      translateExtent,
      nodeExtent,
      nodeOrigin,
      snapGrid,
      nodesDraggable,
      nodesConnectable,
      nodesFocusable,
      edgesFocusable,
      elementsSelectable,
      selectNodesOnDrag,
      elevateNodesOnSelect,
      elevateEdgesOnSelect,
      zIndexMode,
      onlyRenderVisibleElements,
      autoPanOnConnect,
      autoPanOnNodeDrag,
      autoPanOnSelection,
      autoPanSpeed,
      autoPanOnNodeFocus,
      nodeDragThreshold,
      paneDragThreshold,
      connectionDragThreshold,
      connectionRadius,
      connectionMode,
      connectionLineType,
      connectionLineComponent,
      connectionLineStyle,
      connectionLineContainerStyle,
      clickConnect,
      disableKeyboardA11y,
      noDragClass,
      noWheelClass,
      noPanClass,
      selectionMode,
      selectionOnDrag,
      panOnDrag,
      panOnScroll,
      panOnScrollMode,
      panOnScrollSpeed,
      preventScrolling,
      zoomOnScroll,
      zoomOnPinch,
      zoomOnDoubleClick,
      proOptions,
      ariaLabelConfig,
      isValidConnection,
      onmovestart,
      onmove,
      onmoveend,
      onflowerror,
      ondelete,
      onbeforedelete,
      onbeforeconnect,
      onconnect,
      onconnectstart,
      onconnectend,
      onreconnect,
      onreconnectstart,
      onreconnectend,
      onbeforereconnect,
      onclickconnectstart,
      onclickconnectend,
      oninit,
      onnodeschange,
      onedgeschange,
      onselectionchange,
      onselectiondragstart,
      onselectiondrag,
      onselectiondragstop,
      onselectionstart,
      onselectionend,
      onnodeclick,
      onnodecontextmenu,
      onnodedrag,
      onnodedragstart,
      onnodedragstop,
      onnodepointerenter,
      onnodepointerleave,
      onnodepointermove,
      onselectionclick,
      onselectioncontextmenu,
      onedgeclick,
      onedgecontextmenu,
      onedgepointerenter,
      onedgepointerleave,
      onpaneclick,
      onpanecontextmenu,
    };
    untrack(() => {
      store.nodeTypes = snapshot.nodeTypes;
      store.edgeTypes = snapshot.edgeTypes;
      store.defaultEdgeOptions = snapshot.defaultEdgeOptions;
      store.defaultMarkerColor = snapshot.defaultMarkerColor;
      store.minZoom = snapshot.minZoom;
      store.maxZoom = snapshot.maxZoom;
      store.translateExtent = snapshot.translateExtent;
      store.nodeExtent = snapshot.nodeExtent;
      store.nodeOrigin = snapshot.nodeOrigin;
      store.snapGrid = snapshot.snapGrid;
      store.nodesDraggable = snapshot.nodesDraggable;
      store.nodesConnectable = snapshot.nodesConnectable;
      store.nodesFocusable = snapshot.nodesFocusable;
      store.edgesFocusable = snapshot.edgesFocusable;
      store.elementsSelectable = snapshot.elementsSelectable;
      store.selectNodesOnDrag = snapshot.selectNodesOnDrag;
      store.elevateNodesOnSelect = snapshot.elevateNodesOnSelect;
      store.elevateEdgesOnSelect = snapshot.elevateEdgesOnSelect;
      store.zIndexMode = snapshot.zIndexMode;
      store.onlyRenderVisibleElements = snapshot.onlyRenderVisibleElements;
      store.autoPanOnConnect = snapshot.autoPanOnConnect;
      store.autoPanOnNodeDrag = snapshot.autoPanOnNodeDrag;
      store.autoPanOnSelection = snapshot.autoPanOnSelection;
      store.autoPanSpeed = snapshot.autoPanSpeed;
      store.autoPanOnNodeFocus = snapshot.autoPanOnNodeFocus;
      store.nodeDragThreshold = snapshot.nodeDragThreshold;
      store.paneDragThreshold = snapshot.paneDragThreshold;
      store.connectionDragThreshold = snapshot.connectionDragThreshold;
      store.connectionRadius = snapshot.connectionRadius;
      store.connectionMode = snapshot.connectionMode;
      store.connectionLineType = snapshot.connectionLineType;
      store.connectionLineComponent = snapshot.connectionLineComponent;
      store.connectionLineStyle = snapshot.connectionLineStyle;
      store.connectionLineContainerStyle = snapshot.connectionLineContainerStyle;
      store.clickConnect = snapshot.clickConnect;
      store.disableKeyboardA11y = snapshot.disableKeyboardA11y;
      store.noDragClass = snapshot.noDragClass;
      store.noWheelClass = snapshot.noWheelClass;
      store.noPanClass = snapshot.noPanClass;
      store.selectionMode = snapshot.selectionMode;
      store.selectionOnDrag = snapshot.selectionOnDrag;
      store.panOnDrag = snapshot.panOnDrag;
      store.panOnScroll = snapshot.panOnScroll;
      store.panOnScrollMode = snapshot.panOnScrollMode;
      store.panOnScrollSpeed = snapshot.panOnScrollSpeed;
      store.preventScrolling = snapshot.preventScrolling;
      store.zoomOnScroll = snapshot.zoomOnScroll;
      store.zoomOnPinch = snapshot.zoomOnPinch;
      store.zoomOnDoubleClick = snapshot.zoomOnDoubleClick;
      store.proOptions = snapshot.proOptions;
      store.ariaLabelConfig = { ...defaultAriaLabelConfig, ...(snapshot.ariaLabelConfig ?? {}) };
      store.isValidConnection = snapshot.isValidConnection;
      store.onmovestart = snapshot.onmovestart;
      store.onmove = snapshot.onmove;
      store.onmoveend = snapshot.onmoveend;
      store.onflowerror = snapshot.onflowerror;
      store.ondelete = snapshot.ondelete;
      store.onbeforedelete = snapshot.onbeforedelete;
      store.onbeforeconnect = snapshot.onbeforeconnect;
      store.onconnect = snapshot.onconnect;
      store.onconnectstart = snapshot.onconnectstart;
      store.onconnectend = snapshot.onconnectend;
      store.onreconnect = snapshot.onreconnect;
      store.onreconnectstart = snapshot.onreconnectstart;
      store.onreconnectend = snapshot.onreconnectend;
      store.onbeforereconnect = snapshot.onbeforereconnect;
      store.onclickconnectstart = snapshot.onclickconnectstart;
      store.onclickconnectend = snapshot.onclickconnectend;
      store.oninit = snapshot.oninit;
      store.onnodeschange = snapshot.onnodeschange;
      store.onedgeschange = snapshot.onedgeschange;
      store.onselectionchange = snapshot.onselectionchange;
      store.onselectiondragstart = snapshot.onselectiondragstart;
      store.onselectiondrag = snapshot.onselectiondrag;
      store.onselectiondragstop = snapshot.onselectiondragstop;
      store.onselectionstart = snapshot.onselectionstart;
      store.onselectionend = snapshot.onselectionend;
      store.onnodeclick = snapshot.onnodeclick;
      store.onnodecontextmenu = snapshot.onnodecontextmenu;
      store.onnodedrag = snapshot.onnodedrag;
      store.onnodedragstart = snapshot.onnodedragstart;
      store.onnodedragstop = snapshot.onnodedragstop;
      store.onnodepointerenter = snapshot.onnodepointerenter;
      store.onnodepointerleave = snapshot.onnodepointerleave;
      store.onnodepointermove = snapshot.onnodepointermove;
      store.onselectionclick = snapshot.onselectionclick;
      store.onselectioncontextmenu = snapshot.onselectioncontextmenu;
      store.onedgeclick = snapshot.onedgeclick;
      store.onedgecontextmenu = snapshot.onedgecontextmenu;
      store.onedgepointerenter = snapshot.onedgepointerenter;
      store.onedgepointerleave = snapshot.onedgepointerleave;
      store.onpaneclick = snapshot.onpaneclick;
      store.onpanecontextmenu = snapshot.onpanecontextmenu;
    });
  });

  // Sync nodes prop -> store
  $effect(() => {
    const current = nodes;
    if (current !== lastPropNodes) {
      lastPropNodes = current;
      untrack(() => {
        store.setNodes(current);
        lastStoreNodes = store.nodes;
      });
    }
  });
  // Sync store -> bindable nodes prop
  $effect(() => {
    const storeNodes = store.nodes;
    if (storeNodes !== lastStoreNodes) {
      lastStoreNodes = storeNodes;
      nodes = storeNodes;
      lastPropNodes = untrack(() => nodes);
    }
  });

  // Sync edges prop -> store
  $effect(() => {
    const current = edges;
    if (current !== lastPropEdges) {
      lastPropEdges = current;
      untrack(() => {
        store.setEdges(current);
        lastStoreEdges = store.edges;
      });
    }
  });
  // Sync store -> bindable edges prop
  $effect(() => {
    const storeEdges = store.edges;
    if (storeEdges !== lastStoreEdges) {
      lastStoreEdges = storeEdges;
      edges = storeEdges;
      lastPropEdges = untrack(() => edges);
    }
  });

  // Sync controlled viewport prop -> store
  $effect(() => {
    if (viewport) {
      const sv = store.viewport;
      if (viewport.x !== sv.x || viewport.y !== sv.y || viewport.zoom !== sv.zoom) {
        store.viewport = viewport;
      }
    }
  });

  // Sync explicit width/height and track DOM resize
  $effect(() => {
    const el = domEl;
    store.domNode = el;
    if (!el) return;
    const syncSize = () => {
      const rect = el.getBoundingClientRect();
      store.width = width ?? (rect.width || 0);
      store.height = height ?? (rect.height || 0);
    };
    syncSize();
    store.viewportInitialized = true;
    if (typeof ResizeObserver !== 'undefined') {
      const ro = new ResizeObserver(syncSize);
      ro.observe(el);
      return () => ro.disconnect();
    }
  });

  // Apply initialViewport once if not using fitView
  let appliedInitialViewport = false;
  $effect(() => {
    if (initialViewport && !fitView && !appliedInitialViewport) {
      appliedInitialViewport = true;
      store.viewport = initialViewport;
    }
  });

  // Mount zero-D3 WasmPanZoom on pane
  $effect(() => {
    const el = paneEl;
    store.paneNode = el;
    if (!el) return;
    panZoomInstance = new WasmPanZoom(el, store.engine);
    store.panZoom = panZoomInstance;
    return () => {
      panZoomInstance?.destroy();
      panZoomInstance = null;
      store.panZoom = null;
    };
  });

  // Keep WasmPanZoom options synced
  $effect(() => {
    panZoomInstance?.update({
      noWheelClassName: store.noWheelClass,
      noPanClassName: store.noPanClass,
      userSelectionActive: store.userSelectionActive,
      panOnScroll: store.panOnScroll,
      panOnDrag:
        store.selectionKeyPressed && store.elementsSelectable ? false : store.panOnDrag,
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
        store.viewport = vp;
        if (viewport !== undefined) {
          viewport = vp;
        }
      },
      onDraggingChange: (isDragging) => {
        store.dragging = isDragging;
      },
      onPanZoomStart: store.onmovestart,
      onPanZoom: store.onmove,
      onPanZoomEnd: store.onmoveend,
      onPaneContextMenu: (event) => {
        store.onpanecontextmenu?.({ event });
      },
    });
  });

  // Initial fitView & oninit callback
  $effect(() => {
    if (store.viewportInitialized && !fitViewDone && fitView && (store.nodesInitialized || store.nodes.length === 0)) {
      fitViewDone = true;
      void store.fitView(fitViewOptions);
    }
    if (store.viewportInitialized && !initCalled) {
      initCalled = true;
      store.oninit?.();
    }
  });

  // Selection box drag on pane
  function handlePanePointerDown(event: PointerEvent) {
    const el = paneEl;
    if (!el || event.button !== 0 || event.target !== el) return;
    const canSelectBox =
      (store.selectionKeyPressed && store.elementsSelectable) ||
      (store.selectionOnDrag && store.panOnDrag !== true && !(Array.isArray(store.panOnDrag) && store.panOnDrag.includes(0)));
    if (!canSelectBox) return;

    event.stopPropagation();
    const bounds = el.getBoundingClientRect();
    const startX = event.clientX - bounds.left;
    const startY = event.clientY - bounds.top;
    const doc = getHostForElement(el);
    let started = false;

    const onMove = (moveEvent: PointerEvent) => {
      const currX = moveEvent.clientX - bounds.left;
      const currY = moveEvent.clientY - bounds.top;
      const rect: SelectionRect = {
        x: Math.min(startX, currX),
        y: Math.min(startY, currY),
        width: Math.abs(currX - startX),
        height: Math.abs(currY - startY),
        startX,
        startY,
      };
      if (!started) {
        if (Math.hypot(rect.width, rect.height) < store.paneDragThreshold) return;
        started = true;
        store.userSelectionActive = true;
        store.onselectionstart?.(moveEvent);
      }
      store.selectionRect = rect;
      const selectedIds = store.engine.getNodesInside(
        rect,
        store.selectionMode === SelectionMode.Partial,
        true,
      ) as string[];
      store.addSelectedNodes(selectedIds);
    };

    const onUp = (upEvent: PointerEvent) => {
      doc.removeEventListener('pointermove', onMove as EventListener);
      doc.removeEventListener('pointerup', onUp as EventListener);
      doc.removeEventListener('pointercancel', onUp as EventListener);
      if (started) {
        store.userSelectionActive = false;
        store.selectionRect = null;
        store.onselectionend?.(upEvent);
      }
    };

    doc.addEventListener('pointermove', onMove as EventListener);
    doc.addEventListener('pointerup', onUp as EventListener);
    doc.addEventListener('pointercancel', onUp as EventListener);
  }

  function handlePaneClick(event: MouseEvent) {
    if (event.target !== paneEl) return;
    store.unselectNodesAndEdges();
    store.onpaneclick?.({ event });
  }

  function handlePaneContextMenu(event: MouseEvent) {
    if (event.target !== paneEl) return;
    store.onpanecontextmenu?.({ event });
  }

  const rootStyle = $derived(
    mergeStyles(
      'position: relative; width: 100%; height: 100%; overflow: hidden',
      width !== undefined ? `width: ${width}px` : undefined,
      height !== undefined ? `height: ${height}px` : undefined,
      style,
    ),
  );
  const viewportTransform = $derived(
    `transform: translate(${store.viewport.x}px, ${store.viewport.y}px) scale(${store.viewport.zoom});`,
  );
  const paneDraggable = $derived(
    store.panOnDrag === true || (Array.isArray(store.panOnDrag) && store.panOnDrag.length > 0),
  );
</script>

<div
  bind:this={domEl}
  {id}
  class={['wasm-flow', 'wasm-flow__container', resolvedColorMode, className]}
  style={rootStyle}
  data-testid="wf__wrapper"
>
  <div class="wasm-flow__renderer wasm-flow__container">
    <!-- svelte-ignore a11y_click_events_have_key_events -->
    <!-- svelte-ignore a11y_no_static_element_interactions -->
    <div
      bind:this={paneEl}
      class={[
        'wasm-flow__pane',
        'wasm-flow__container',
        {
          draggable: paneDraggable,
          dragging: store.dragging,
          selection: store.selectionKeyPressed || store.selectionOnDrag,
        },
      ]}
      onpointerdown={handlePanePointerDown}
      onclick={handlePaneClick}
      oncontextmenu={handlePaneContextMenu}
    >
      <div class="wasm-flow__viewport wasm-flow__container" style={viewportTransform}>
        <div class="wasm-flow__viewport-back"></div>
        <div class="wasm-flow__edges wasm-flow__container">
          <MarkerDefinition />
          {#each store.visibleEdgeIds as edgeId (edgeId)}
            <EdgeWrapper id={edgeId} />
          {/each}
        </div>
        <ConnectionLine />
        <div class="wasm-flow__edgelabel-renderer wasm-flow__edge-labels"></div>
        <div class="wasm-flow__nodes wasm-flow__container">
          {#each store.visibleNodeIds as nodeId (nodeId)}
            <NodeWrapper id={nodeId} />
          {/each}
        </div>
        <div class="wasm-flow__viewport-front"></div>
      </div>
      <UserSelection />
      <NodesSelection />
    </div>
  </div>
  <KeyHandler
    {selectionKey}
    {deleteKey}
    {panActivationKey}
    {multiSelectionKey}
    {zoomActivationKey}
  />
  {@render children?.()}
  <Attribution {proOptions} position={attributionPosition} />
  <A11yDescriptions />
</div>
