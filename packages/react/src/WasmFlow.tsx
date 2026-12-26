import {
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type MouseEvent as ReactMouseEvent,
  type PointerEvent as ReactPointerEvent,
  type WheelEvent as ReactWheelEvent,
} from 'react';
import {
  ConnectionLineType,
  ConnectionMode,
  defaultAriaLabelConfig,
  getHostForElement,
  infiniteExtent,
  PanOnScrollMode,
  SelectionMode,
  WasmDrag,
  WasmPanZoom,
  type NodeOrigin,
  type Rect,
  type SelectionRect,
  type SnapGrid,
} from '@wasmflow-rs/system';
import { builtinNodeTypes } from './components/Nodes';
import { builtinEdgeTypes } from './components/Edges';
import { NodeWrapper } from './components/NodeWrapper';
import { EdgeWrapper } from './components/EdgeWrapper';
import { ConnectionLine } from './components/ConnectionLine';
import { MarkerDefinitions } from './components/Additional';
import { BatchProvider } from './components/BatchProvider';
import { SelectionListener } from './components/SelectionListener';
import { A11yDescriptions, Attribution } from './components/ui';
import { StoreContext, useStoreApi } from './contexts';
import { HandleConfigProvider } from './contexts/HandleConfigContext';
import {
  useConnectionStore,
  useGlobalKeyHandler,
  useIsomorphicLayoutEffect,
  useKeyPress,
  useNodeOrEdgeTypesWarning,
  useNodesStore,
  useOnInitHandler,
  useOptionsStore,
  useResizeHandler,
  useResizeObserver,
  useSelectionStore,
  useStylesLoadedWarning,
  useViewportStore,
  useViewportSync,
  useVisibleEdgeIds,
  useVisibleNodeIds,
  useWasmFlow,
} from './hooks';
import { WasmFlowStore } from './store';
import type { Edge, Node, WasmFlowProps } from './types';

const DEFAULT_NODE_ORIGIN: NodeOrigin = [0, 0];
const DEFAULT_SNAP_GRID: SnapGrid = [15, 15];

function useResolvedColorMode(mode: WasmFlowProps['colorMode']): 'light' | 'dark' {
  const readMode = (): 'light' | 'dark' => {
    if (mode === 'light' || mode === 'dark') {
      return mode;
    }
    if (typeof document !== 'undefined') {
      const htmlTheme = document.documentElement.getAttribute('data-theme');
      if (htmlTheme === 'dark' || htmlTheme === 'light') {
        return htmlTheme;
      }
    }
    if (typeof window !== 'undefined' && window.matchMedia) {
      return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    }
    return 'light';
  };

  const [resolved, setResolved] = useState<'light' | 'dark'>(readMode);

  useEffect(() => {
    if (mode === 'light' || mode === 'dark') {
      setResolved(mode);
      return;
    }
    const sync = () => setResolved(readMode());
    sync();

    const mq =
      typeof window !== 'undefined' && window.matchMedia
        ? window.matchMedia('(prefers-color-scheme: dark)')
        : null;
    mq?.addEventListener('change', sync);

    const observer =
      typeof MutationObserver !== 'undefined' && typeof document !== 'undefined'
        ? new MutationObserver(sync)
        : null;
    observer?.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-theme'],
    });

    return () => {
      mq?.removeEventListener('change', sync);
      observer?.disconnect();
    };
  }, [mode]);

  return resolved;
}

function NodeRenderer({ onlyRenderVisibleElements }: { onlyRenderVisibleElements: boolean }) {
  const store = useStoreApi();
  const visibleNodeIds = useVisibleNodeIds(onlyRenderVisibleElements);
  const resizeObserver = useResizeObserver();

  useEffect(() => {
    store.flushPendingMeasurements();
  });

  return (
    <div
      className="wasm-flow__nodes"
      style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%' }}
    >
      {visibleNodeIds.map((id) => (
        <NodeWrapper key={id} id={id} resizeObserver={resizeObserver} />
      ))}
    </div>
  );
}

function EdgeRenderer({ onlyRenderVisibleElements }: { onlyRenderVisibleElements: boolean }) {
  const visibleEdgeIds = useVisibleEdgeIds(onlyRenderVisibleElements);
  return (
    <div
      className="wasm-flow__edges"
      style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%' }}
    >
      <MarkerDefinitions />
      {visibleEdgeIds.map((id) => (
        <EdgeWrapper key={id} id={id} />
      ))}
    </div>
  );
}

function NodesSelection({
  onSelectionContextMenu,
}: {
  onSelectionContextMenu?: (event: ReactMouseEvent, nodes: Node[]) => void;
}) {
  const store = useStoreApi();
  const rectRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<WasmDrag | null>(null);
  const active = useSelectionStore((s) => s.nodesSelectionActive);
  const nodeVersion = useNodesStore((s) => s.version);
  const transform = useViewportStore((s) => s.transform);

  void nodeVersion;

  const selected = store.nodesStore
    .getState()
    .internalNodes.filter((n) => n.selected && !n.hidden);
  const show = active && selected.length > 1;

  useEffect(() => {
    const el = rectRef.current;
    if (!show || !el) {
      dragRef.current?.destroy();
      dragRef.current = null;
      return;
    }
    if (!dragRef.current) {
      dragRef.current = new WasmDrag(el, store.engine);
    }
    dragRef.current.update({
      getPaneElement: () => store.optionsStore.getState().paneNode,
      getMultiSelectionActive: () => true,
      getAutoPanOnNodeDrag: () => store.optionsStore.getState().autoPanOnNodeDrag,
      getAutoPanSpeed: () => store.optionsStore.getState().autoPanSpeed,
      panBy: (d) => store.optionsStore.getState().panZoom?.panBy(d.x, d.y) ?? false,
      onChanges: (changes, dragItems, phase, event) => {
        if (changes.length) {
          store.emitNodeChanges(changes);
        }
        const opts = store.optionsStore.getState();
        const userNodes = dragItems
          .map((item) => store.nodesStore.getState().nodes.find((n) => n.id === item.id))
          .filter((n): n is Node => Boolean(n));
        if (phase === 'start') {
          opts.onSelectionDragStart?.(event, userNodes);
        } else if (phase === 'drag') {
          opts.onSelectionDrag?.(event, userNodes);
        } else {
          opts.onSelectionDragStop?.(event, userNodes);
        }
      },
    });
    return () => {
      dragRef.current?.destroy();
      dragRef.current = null;
    };
  }, [show, store]);

  if (!show) {
    return null;
  }

  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const n of selected) {
    const w = n.measured.width ?? n.width ?? n.initialWidth ?? 0;
    const h = n.measured.height ?? n.height ?? n.initialHeight ?? 0;
    minX = Math.min(minX, n.internals.positionAbsolute.x);
    minY = Math.min(minY, n.internals.positionAbsolute.y);
    maxX = Math.max(maxX, n.internals.positionAbsolute.x + w);
    maxY = Math.max(maxY, n.internals.positionAbsolute.y + h);
  }

  return (
    <div
      className="wasm-flow__nodesselection wasm-flow__container nopan"
      style={{ transform: `translate(${transform[0]}px, ${transform[1]}px) scale(${transform[2]})` }}
    >
      <div
        ref={rectRef}
        className="wasm-flow__nodesselection-rect"
        style={{
          width: maxX - minX,
          height: maxY - minY,
          transform: `translate(${minX}px, ${minY}px)`,
        }}
        onContextMenu={(event) => {
          if (!onSelectionContextMenu) {
            return;
          }
          const userNodes = store.nodesStore.getState().nodes.filter((n) => n.selected);
          onSelectionContextMenu(event, userNodes);
        }}
      />
    </div>
  );
}

function UserSelection() {
  const rect = useSelectionStore((s) => s.userSelectionRect);
  if (!rect) {
    return null;
  }
  return (
    <div
      className="wasm-flow__selection wasm-flow__container"
      style={{
        width: rect.width,
        height: rect.height,
        transform: `translate(${rect.x}px, ${rect.y}px)`,
        pointerEvents: 'none',
      }}
    />
  );
}

function GraphView<NodeType extends Node = Node, EdgeType extends Edge = Edge>(
  props: WasmFlowProps<NodeType, EdgeType>,
) {
  const {
    nodes,
    edges,
    defaultNodes,
    defaultEdges,
    nodeTypes,
    edgeTypes,
    defaultEdgeOptions,
    onNodesChange,
    onEdgesChange,
    onConnect,
    onConnectStart,
    onConnectEnd,
    onClickConnectStart,
    onClickConnectEnd,
    onReconnect,
    onReconnectStart,
    onReconnectEnd,
    onNodesDelete,
    onEdgesDelete,
    onDelete,
    onBeforeDelete,
    onNodeClick,
    onNodeDoubleClick,
    onNodeMouseEnter,
    onNodeMouseMove,
    onNodeMouseLeave,
    onNodeContextMenu,
    onNodeDragStart,
    onNodeDrag,
    onNodeDragStop,
    onSelectionDragStart,
    onSelectionDrag,
    onSelectionDragStop,
    onSelectionStart,
    onSelectionEnd,
    onSelectionContextMenu,
    onSelectionChange,
    onEdgeClick,
    onEdgeDoubleClick,
    onEdgeMouseEnter,
    onEdgeMouseMove,
    onEdgeMouseLeave,
    onEdgeContextMenu,
    onPaneScroll,
    onPaneClick,
    onPaneContextMenu,
    onPaneMouseEnter,
    onPaneMouseMove,
    onPaneMouseLeave,
    onMoveStart,
    onMove,
    onMoveEnd,
    onViewportChange,
    onInit,
    onError,
    isValidConnection,
    connectionMode = ConnectionMode.Strict,
    connectionLineType = ConnectionLineType.Bezier,
    connectionLineStyle,
    connectionLineComponent,
    connectionLineContainerStyle,
    connectionLineWrapperStyles,
    connectionRadius = 20,
    connectionDragThreshold = 1,
    connectOnClick = true,
    edgesReconnectable,
    reconnectRadius = 10,
    defaultMarkerColor,
    defaultViewport,
    viewport,
    fitView = false,
    fitViewOptions,
    minZoom = 0.5,
    maxZoom = 2,
    translateExtent = infiniteExtent,
    nodeExtent = infiniteExtent,
    nodeOrigin = DEFAULT_NODE_ORIGIN,
    snapToGrid = false,
    snapGrid = DEFAULT_SNAP_GRID,
    nodesDraggable = true,
    nodesConnectable = true,
    nodesFocusable = true,
    edgesFocusable = true,
    elementsSelectable = true,
    selectNodesOnDrag = true,
    elevateNodesOnSelect = true,
    elevateEdgesOnSelect = false,
    zIndexMode = 'basic',
    onlyRenderVisibleElements = false,
    autoPanOnConnect = true,
    autoPanOnNodeDrag = true,
    autoPanOnSelection = true,
    autoPanOnNodeFocus = true,
    autoPanSpeed = 15,
    clickDistance = 0,
    nodeDragThreshold = 1,
    paneDragThreshold = 1,
    panOnDrag = true,
    panOnScroll = false,
    panOnScrollMode = PanOnScrollMode.Free,
    panOnScrollSpeed = 0.5,
    preventScrolling = true,
    zoomOnScroll = true,
    zoomOnPinch = true,
    zoomOnDoubleClick = true,
    selectionOnDrag = false,
    selectionMode = SelectionMode.Partial,
    selectionKeyCode = 'Shift',
    multiSelectionKeyCode = ['Meta', 'Control'],
    deleteKeyCode = ['Backspace', 'Delete'],
    panActivationKeyCode = 'Space',
    zoomActivationKeyCode = null,
    disableKeyboardA11y = false,
    noDragClassName = 'nodrag',
    noWheelClassName = 'nowheel',
    noPanClassName = 'nopan',
    colorMode,
    forceColorMode,
    width,
    height,
    debug = false,
    ariaLabelConfig,
    proOptions,
    attributionPosition,
    id,
    className,
    style,
    children,
    ...rest
  } = props;

  const store = useStoreApi<NodeType, EdgeType>();
  const instance = useWasmFlow<NodeType, EdgeType>();
  const rootRef = useRef<HTMLDivElement>(null);
  const paneRef = useRef<HTMLDivElement>(null);
  const defaultNodesAppliedRef = useRef(false);
  const defaultEdgesAppliedRef = useRef(false);
  const selectionStartRef = useRef<{
    startX: number;
    startY: number;
    rect: DOMRect;
    started: boolean;
  } | null>(null);

  const transform = useViewportStore((s) => s.transform);
  const paneDragging = useViewportStore((s) => s.paneDragging);
  const userSelectionActive = useSelectionStore((s) => s.userSelectionActive);
  const connectionInProgress = useConnectionStore((s) => s.connection.inProgress);
  const storePanOnDrag = useOptionsStore((s) => s.panOnDrag);
  const storeSelectionOnDrag = useOptionsStore((s) => s.selectionOnDrag);
  const storeSelectionMode = useOptionsStore((s) => s.selectionMode);

  const selPressed = useKeyPress(selectionKeyCode);
  const panKeyPressed = useKeyPress(panActivationKeyCode);
  const zoomKeyPressed = useKeyPress(zoomActivationKeyCode);

  useGlobalKeyHandler({ deleteKeyCode, multiSelectionKeyCode });
  useNodeOrEdgeTypesWarning(nodeTypes);
  useNodeOrEdgeTypesWarning(edgeTypes);
  useStylesLoadedWarning();
  useResizeHandler(paneRef);
  useViewportSync(viewport);
  useOnInitHandler(onInit, instance);

  const resolvedColor = useResolvedColorMode(forceColorMode ?? colorMode);
  const panOnDragLeft =
    storePanOnDrag === true || (Array.isArray(storePanOnDrag) && storePanOnDrag.includes(0));
  const selectionActive =
    elementsSelectable && (selPressed || (storeSelectionOnDrag && !panOnDragLeft && !panKeyPressed));

  useEffect(() => {
    store.optionsStore.setState({
      panActivationKeyPressed: panKeyPressed,
      zoomActivationKeyPressed: zoomKeyPressed,
    });
  }, [panKeyPressed, zoomKeyPressed, store]);

  const mergedNodeTypes = useMemo(
    () => ({ ...builtinNodeTypes, ...(nodeTypes ?? {}) }),
    [nodeTypes],
  );
  const mergedEdgeTypes = useMemo(
    () => ({ ...builtinEdgeTypes, ...(edgeTypes ?? {}) }),
    [edgeTypes],
  );
  const mergedAriaLabelConfig = useMemo(
    () => ({ ...defaultAriaLabelConfig, ...(ariaLabelConfig ?? {}) }),
    [ariaLabelConfig],
  );

  // Sync interactive flags only when their props change so <Controls /> lock toggle persists.
  useIsomorphicLayoutEffect(() => {
    store.optionsStore.setState({
      nodesDraggable,
      nodesConnectable,
      elementsSelectable,
    });
    store.syncEngineOptions();
  }, [nodesDraggable, nodesConnectable, elementsSelectable, store]);

  // Sync store options synchronously before child effects run.
  useIsomorphicLayoutEffect(() => {
    store.optionsStore.setState({
      nodeTypes: mergedNodeTypes,
      edgeTypes: mergedEdgeTypes,
      defaultEdgeOptions,
      defaultMarkerColor,
      hasDefaultNodes: defaultNodes !== undefined && nodes === undefined,
      hasDefaultEdges: defaultEdges !== undefined && edges === undefined,
      minZoom,
      maxZoom,
      translateExtent,
      nodeExtent,
      nodeOrigin,
      snapToGrid,
      snapGrid,
      nodesFocusable,
      edgesFocusable,
      edgesReconnectable: edgesReconnectable ?? Boolean(onReconnect),
      selectNodesOnDrag,
      elevateNodesOnSelect,
      elevateEdgesOnSelect,
      zIndexMode,
      onlyRenderVisibleElements,
      autoPanOnConnect,
      autoPanOnNodeDrag,
      autoPanOnSelection,
      autoPanOnNodeFocus,
      autoPanSpeed,
      clickDistance,
      nodeDragThreshold,
      paneDragThreshold,
      connectionRadius,
      connectionDragThreshold,
      connectionMode,
      connectionLineType,
      connectionLineComponent,
      connectOnClick,
      reconnectRadius,
      panOnDrag,
      panOnScroll,
      panOnScrollMode,
      panOnScrollSpeed,
      preventScrolling,
      zoomOnScroll,
      zoomOnPinch,
      zoomOnDoubleClick,
      selectionOnDrag,
      selectionMode,
      disableKeyboardA11y,
      debug,
      noDragClassName,
      noWheelClassName,
      noPanClassName,
      ariaLabelConfig: mergedAriaLabelConfig,
      fitViewOnInit: fitView,
      fitViewOptions,
      onNodesChange: onNodesChange ?? null,
      onEdgesChange: onEdgesChange ?? null,
      onConnect,
      onConnectStart,
      onConnectEnd,
      onClickConnectStart,
      onClickConnectEnd,
      onReconnect,
      onReconnectStart,
      onReconnectEnd,
      onNodesDelete,
      onEdgesDelete,
      onDelete,
      onBeforeDelete,
      onNodeClick,
      onNodeDoubleClick,
      onNodeMouseEnter,
      onNodeMouseMove,
      onNodeMouseLeave,
      onNodeContextMenu,
      onNodeDragStart,
      onNodeDrag,
      onNodeDragStop,
      onSelectionDragStart,
      onSelectionDrag,
      onSelectionDragStop,
      onSelectionChange,
      onEdgeClick,
      onEdgeDoubleClick,
      onEdgeMouseEnter,
      onEdgeMouseMove,
      onEdgeMouseLeave,
      onEdgeContextMenu,
      onMoveStart,
      onMove,
      onMoveEnd,
      onViewportChange,
      onError,
      isValidConnection,
    });
    store.syncEngineOptions();
  });

  // Sync controlled/default nodes & edges into Rust engine
  useIsomorphicLayoutEffect(() => {
    if (nodes !== undefined) {
      store.setNodes(nodes);
    } else if (defaultNodes !== undefined && !defaultNodesAppliedRef.current) {
      defaultNodesAppliedRef.current = true;
      store.setNodes(defaultNodes);
    }
  }, [nodes, defaultNodes, store]);

  useIsomorphicLayoutEffect(() => {
    if (edges !== undefined) {
      store.setEdges(edges);
    } else if (defaultEdges !== undefined && !defaultEdgesAppliedRef.current) {
      defaultEdgesAppliedRef.current = true;
      store.setEdges(defaultEdges);
    }
  }, [edges, defaultEdges, store]);

  const applyPanZoomOptions = (pz: WasmPanZoom) => {
    pz.update({
      noWheelClassName,
      noPanClassName,
      userSelectionActive,
      panOnScroll,
      panOnDrag: panKeyPressed ? true : panOnDrag,
      panOnScrollMode,
      panOnScrollSpeed,
      preventScrolling,
      zoomOnPinch,
      zoomOnScroll,
      zoomOnDoubleClick,
      panActivationKeyPressed: panKeyPressed,
      zoomActivationKeyPressed: zoomKeyPressed,
      selectionActive,
      connectionInProgress,
      paneDragThreshold,
      lib: 'wasm',
      onViewportChange: (vp) => store.setViewportState(vp),
      onDraggingChange: (dragging) => store.viewportStore.setState({ paneDragging: dragging }),
      onPanZoomStart: (e, vp) => {
        const opts = store.optionsStore.getState();
        opts.onMoveStart?.(e, vp);
        opts.onViewportChangeStart?.(vp);
      },
      onPanZoom: (e, vp) => store.optionsStore.getState().onMove?.(e, vp),
      onPanZoomEnd: (e, vp) => {
        const opts = store.optionsStore.getState();
        opts.onMoveEnd?.(e, vp);
        opts.onViewportChangeEnd?.(vp);
      },
      onPaneContextMenu: (e) => {
        if (debug) {
          console.debug('[WasmFlow] pane context menu', e);
        }
        onPaneContextMenu?.(e);
      },
    });
  };

  // Mount DOM refs and zero-D3 WasmPanZoom controller
  useEffect(() => {
    const root = rootRef.current;
    const pane = paneRef.current;
    if (!root || !pane) {
      return;
    }
    const pz = new WasmPanZoom(pane, store.engine);
    applyPanZoomOptions(pz);
    if (defaultViewport) {
      const vp = store.engine.setViewport(defaultViewport) as {
        x: number;
        y: number;
        zoom: number;
      };
      store.setViewportState(vp);
    }
    store.optionsStore.setState({ domNode: root, paneNode: pane, panZoom: pz });
    store.flushQueuedFitView(store.nodesStore.getState().nodesInitialized);

    return () => {
      pz.destroy();
      store.optionsStore.setState({ panZoom: null });
    };
  }, [store]);

  // Keep WasmPanZoom options synced
  useEffect(() => {
    const pz = store.optionsStore.getState().panZoom;
    if (!pz) {
      return;
    }
    applyPanZoomOptions(pz);
  });

  // Box selection handlers (move/up bound on host Document/ShadowRoot so drags released outside pane still finish)
  const cleanupSelectionRef = useRef<(() => void) | null>(null);

  useEffect(() => () => cleanupSelectionRef.current?.(), []);

  const handlePanePointerMove = (e: PointerEvent) => {
    const start = selectionStartRef.current;
    if (!start) {
      return;
    }
    const x = e.clientX - start.rect.left;
    const y = e.clientY - start.rect.top;
    if (!start.started) {
      const required = selPressed ? 0 : paneDragThreshold;
      if (Math.hypot(x - start.startX, y - start.startY) <= required) {
        return;
      }
      start.started = true;
      onSelectionStart?.(e as unknown as ReactPointerEvent<HTMLDivElement>);
    }

    const selRect: SelectionRect = {
      x: Math.min(start.startX, x),
      y: Math.min(start.startY, y),
      width: Math.abs(x - start.startX),
      height: Math.abs(y - start.startY),
      startX: start.startX,
      startY: start.startY,
    };
    store.selectionStore.setState({ userSelectionActive: true, userSelectionRect: selRect });

    const query: Rect = { x: selRect.x, y: selRect.y, width: selRect.width, height: selRect.height };
    const ids = store.engine.getNodesInside(
      query,
      storeSelectionMode === SelectionMode.Partial,
      true,
    ) as string[];
    store.addSelectedNodes(ids);
  };

  const handlePanePointerUp = (e: PointerEvent) => {
    const start = selectionStartRef.current;
    if (!start) {
      return;
    }
    selectionStartRef.current = null;
    cleanupSelectionRef.current?.();
    cleanupSelectionRef.current = null;
    try {
      paneRef.current?.releasePointerCapture?.(e.pointerId);
    } catch {
      // ignore if capture was already released
    }
    store.selectionStore.setState({
      userSelectionActive: false,
      userSelectionRect: null,
    });
    if (start.started) {
      onSelectionEnd?.(e as unknown as ReactPointerEvent<HTMLDivElement>);
    }
  };

  const onPanePointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'touch' && panOnDrag !== false && !selPressed) {
      return;
    }
    if (!selectionActive || e.button !== 0 || e.target !== paneRef.current) {
      return;
    }
    cleanupSelectionRef.current?.();
    const pane = paneRef.current;
    const rect = pane.getBoundingClientRect();
    const startX = e.clientX - rect.left;
    const startY = e.clientY - rect.top;
    selectionStartRef.current = { startX, startY, rect, started: false };
    store.selectionStore.setState({
      userSelectionActive: false,
      userSelectionRect: { x: startX, y: startY, width: 0, height: 0, startX, startY },
    });
    e.currentTarget.setPointerCapture?.(e.pointerId);

    const host = getHostForElement(pane);
    const onMove = (ev: Event) => handlePanePointerMove(ev as PointerEvent);
    const onUp = (ev: Event) => handlePanePointerUp(ev as PointerEvent);
    host.addEventListener('pointermove', onMove);
    host.addEventListener('pointerup', onUp);
    host.addEventListener('pointercancel', onUp);
    cleanupSelectionRef.current = () => {
      host.removeEventListener('pointermove', onMove);
      host.removeEventListener('pointerup', onUp);
      host.removeEventListener('pointercancel', onUp);
    };
  };

  const handlePaneClick = (e: ReactMouseEvent<HTMLDivElement>) => {
    if (e.target === paneRef.current) {
      store.unselectNodesAndEdges();
      if (store.connectionStore.getState().clickStartHandle) {
        const opts = store.optionsStore.getState();
        store.updateConnectionClickStart(null);
        opts.onClickConnectEnd?.(e.nativeEvent, {
          isValid: null,
          from: null,
          fromHandle: null,
          fromPosition: null,
          fromNode: null,
          to: null,
          toHandle: null,
          toPosition: null,
          toNode: null,
          pointer: null,
        });
      }
      onPaneClick?.(e);
    }
  };

  const handlePaneContextMenu = (e: ReactMouseEvent<HTMLDivElement>) => {
    if (e.target === paneRef.current) {
      if (Array.isArray(panOnDrag) && panOnDrag.includes(2)) {
        e.preventDefault();
        return;
      }
      onPaneContextMenu?.(e);
    }
  };

  const handlePaneWheel = onPaneScroll
    ? (e: ReactWheelEvent<HTMLDivElement>) => {
        if (e.target === paneRef.current) {
          onPaneScroll(e);
        }
      }
    : undefined;

  const handlePaneMouseEnter = onPaneMouseEnter
    ? (e: ReactMouseEvent<HTMLDivElement>) => {
        onPaneMouseEnter(e);
      }
    : undefined;

  const handlePaneMouseMove = onPaneMouseMove
    ? (e: ReactMouseEvent<HTMLDivElement>) => {
        if (e.target === paneRef.current) {
          onPaneMouseMove(e);
        }
      }
    : undefined;

  const handlePaneMouseLeave = onPaneMouseLeave
    ? (e: ReactMouseEvent<HTMLDivElement>) => {
        onPaneMouseLeave(e);
      }
    : undefined;

  const paneClasses = [
    'wasm-flow__pane',
    'wasm-flow__container',
    panOnDragLeft ? 'draggable' : '',
    paneDragging ? 'dragging' : '',
    selectionActive || userSelectionActive ? 'selection' : '',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <div
      {...rest}
      ref={rootRef}
      id={id}
      className={['wasm-flow', resolvedColor, className].filter(Boolean).join(' ')}
      style={{
        width: width ?? '100%',
        height: height ?? '100%',
        overflow: 'hidden',
        position: 'relative',
        zIndex: 0,
        ...style,
      }}
      data-testid={
        (rest as Record<string, unknown>)['data-testid'] ?? 'wf__wrapper'
      }
    >
      <HandleConfigProvider>
        <div className="wasm-flow__renderer wasm-flow__container">
          <div
            ref={paneRef}
            className={paneClasses}
            onPointerDown={onPanePointerDown}
            onClick={handlePaneClick}
            onContextMenu={handlePaneContextMenu}
            onWheelCapture={handlePaneWheel}
            onMouseEnter={handlePaneMouseEnter}
            onMouseMove={handlePaneMouseMove}
            onMouseLeave={handlePaneMouseLeave}
          >
            <div
              className="wasm-flow__viewport wasm-flow__container"
              style={{
                transform: `translate(${transform[0]}px, ${transform[1]}px) scale(${transform[2]})`,
              }}
            >
              <EdgeRenderer onlyRenderVisibleElements={onlyRenderVisibleElements} />
              <ConnectionLine
                style={connectionLineStyle}
                containerStyle={connectionLineContainerStyle ?? connectionLineWrapperStyles}
              />
              <div className="wasm-flow__edgelabel-renderer" />
              <NodeRenderer onlyRenderVisibleElements={onlyRenderVisibleElements} />
              <div className="wasm-flow__viewport-portal" />
            </div>
            <NodesSelection
              onSelectionContextMenu={
                onSelectionContextMenu as ((event: ReactMouseEvent, nodes: Node[]) => void) | undefined
              }
            />
            <UserSelection />
          </div>
        </div>
        {children}
        <Attribution proOptions={proOptions} position={attributionPosition} />
        <A11yDescriptions />
        <SelectionListener<NodeType, EdgeType> onSelectionChange={onSelectionChange} />
      </HandleConfigProvider>
    </div>
  );
}

/**
 * Main interactive graph canvas powered by WasmFlow's Rust/WASM engine.
 * Can be used standalone or nested inside `<WasmFlowProvider />`.
 */
export function WasmFlow<NodeType extends Node = Node, EdgeType extends Edge = Edge>(
  props: WasmFlowProps<NodeType, EdgeType>,
) {
  const existingStore = useContext(StoreContext);
  const ownedStoreRef = useRef<WasmFlowStore<NodeType, EdgeType> | null>(null);
  const destroyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  if (!existingStore && !ownedStoreRef.current) {
    ownedStoreRef.current = new WasmFlowStore<NodeType, EdgeType>(props.id);
  }

  useEffect(() => {
    if (destroyTimerRef.current !== null) {
      clearTimeout(destroyTimerRef.current);
      destroyTimerRef.current = null;
    }
    const owned = ownedStoreRef.current;
    return () => {
      destroyTimerRef.current = setTimeout(() => {
        owned?.destroy();
        if (ownedStoreRef.current === owned) {
          ownedStoreRef.current = null;
        }
      }, 0);
    };
  }, []);

  if (existingStore) {
    return <GraphView {...props} />;
  }

  return (
    <StoreContext.Provider value={ownedStoreRef.current}>
      <BatchProvider<NodeType, EdgeType>>
        <GraphView {...props} />
      </BatchProvider>
    </StoreContext.Provider>
  );
}

export const ReactFlow = WasmFlow;
