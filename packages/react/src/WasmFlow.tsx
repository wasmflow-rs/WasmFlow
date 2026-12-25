import {
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type MouseEvent as ReactMouseEvent,
  type PointerEvent as ReactPointerEvent,
} from 'react';
import {
  ConnectionLineType,
  ConnectionMode,
  defaultAriaLabelConfig,
  infiniteExtent,
  isInputDOMNode,
  PanOnScrollMode,
  SelectionMode,
  WasmDrag,
  WasmPanZoom,
  type NodeOrigin,
  type Rect,
  type SelectionRect,
  type SnapGrid,
} from '@wasmflow/system';
import { builtinNodeTypes } from './components/Nodes';
import { builtinEdgeTypes } from './components/Edges';
import { NodeWrapper } from './components/NodeWrapper';
import { EdgeWrapper } from './components/EdgeWrapper';
import { ConnectionLine } from './components/ConnectionLine';
import { MarkerDefinitions } from './components/Additional';
import { A11yDescriptions, Attribution } from './components/ui';
import { StoreContext, useStoreApi } from './contexts';
import {
  useConnectionStore,
  useEdgesStore,
  useKeyPress,
  useNodesStore,
  useOptionsStore,
  useSelectionStore,
  useViewportStore,
  useWasmFlow,
} from './hooks';
import { WasmFlowStore } from './store';
import type { Edge, Node, WasmFlowProps } from './types';

const DEFAULT_NODE_ORIGIN: NodeOrigin = [0, 0];
const DEFAULT_SNAP_GRID: SnapGrid = [15, 15];

function useResolvedColorMode(mode: WasmFlowProps['colorMode'] = 'light'): 'light' | 'dark' {
  const [resolved, setResolved] = useState<'light' | 'dark'>(mode === 'dark' ? 'dark' : 'light');

  useEffect(() => {
    if (mode === 'light' || mode === 'dark') {
      setResolved(mode);
      return;
    }
    if (typeof window === 'undefined' || !window.matchMedia) {
      setResolved('light');
      return;
    }
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const sync = () => setResolved(mq.matches ? 'dark' : 'light');
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, [mode]);

  return resolved;
}

function NodeRenderer() {
  const visibleNodeIds = useNodesStore((s) => s.visibleNodeIds);
  return (
    <div className="wasm-flow__nodes" style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%' }}>
      {visibleNodeIds.map((id) => (
        <NodeWrapper key={id} id={id} />
      ))}
    </div>
  );
}

function EdgeRenderer() {
  const visibleEdgeIds = useEdgesStore((s) => s.visibleEdgeIds);
  return (
    <div className="wasm-flow__edges" style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%' }}>
      <MarkerDefinitions />
      {visibleEdgeIds.map((id) => (
        <EdgeWrapper key={id} id={id} />
      ))}
    </div>
  );
}

function NodesSelection() {
  const store = useStoreApi();
  const rectRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<WasmDrag | null>(null);
  const active = useSelectionStore((s) => s.nodesSelectionActive);
  const nodeVersion = useNodesStore((s) => s.version);
  const transform = useViewportStore((s) => s.transform);

  void nodeVersion;

  const selected = store.nodesStore.getState().internalNodes.filter((n) => n.selected && !n.hidden);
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
  const store = useStoreApi<NodeType, EdgeType>();
  const instance = useWasmFlow<NodeType, EdgeType>();
  const rootRef = useRef<HTMLDivElement>(null);
  const paneRef = useRef<HTMLDivElement>(null);
  const initCalledRef = useRef(false);
  const selectionStartRef = useRef<{ startX: number; startY: number; rect: DOMRect } | null>(null);

  const transform = useViewportStore((s) => s.transform);
  const paneDragging = useViewportStore((s) => s.paneDragging);
  const userSelectionActive = useSelectionStore((s) => s.userSelectionActive);
  const connectionInProgress = useConnectionStore((s) => s.connection.inProgress);
  const panOnDrag = useOptionsStore((s) => s.panOnDrag);
  const selectionOnDrag = useOptionsStore((s) => s.selectionOnDrag);
  const selectionMode = useOptionsStore((s) => s.selectionMode);

  const multiPressed = useKeyPress(props.multiSelectionKeyCode ?? ['Meta', 'Control']);
  const selPressed = useKeyPress(props.selectionKeyCode ?? 'Shift');
  const panKeyPressed = useKeyPress(props.panActivationKeyCode ?? 'Space');
  const zoomKeyPressed = useKeyPress(props.zoomActivationKeyCode ?? null);

  const resolvedColor = useResolvedColorMode(props.colorMode);
  const selectionActive = selPressed || (selectionOnDrag && !panKeyPressed);

  // Sync key states
  useEffect(() => {
    store.selectionStore.setState({ multiSelectionActive: multiPressed });
  }, [multiPressed, store]);

  useEffect(() => {
    store.optionsStore.setState({
      panActivationKeyPressed: panKeyPressed,
      zoomActivationKeyPressed: zoomKeyPressed,
    });
  }, [panKeyPressed, zoomKeyPressed, store]);

  // Global Delete/Backspace handler
  useEffect(() => {
    const deleteCodes =
      props.deleteKeyCode === null
        ? []
        : Array.isArray(props.deleteKeyCode)
          ? props.deleteKeyCode
          : [props.deleteKeyCode ?? 'Backspace', 'Delete'];
    if (!deleteCodes.length) {
      return;
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (isInputDOMNode(e)) {
        return;
      }
      if (deleteCodes.includes(e.key)) {
        const selectedNodes = store.nodesStore.getState().nodes.filter((n) => n.selected);
        const selectedEdges = store.edgesStore.getState().edges.filter((ed) => ed.selected);
        if (selectedNodes.length || selectedEdges.length) {
          e.preventDefault();
          void store.deleteElements({ nodes: selectedNodes, edges: selectedEdges });
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [props.deleteKeyCode, store]);

  const mergedNodeTypes = useMemo(
    () => ({ ...builtinNodeTypes, ...(props.nodeTypes ?? {}) }),
    [props.nodeTypes],
  );
  const mergedEdgeTypes = useMemo(
    () => ({ ...builtinEdgeTypes, ...(props.edgeTypes ?? {}) }),
    [props.edgeTypes],
  );
  const mergedAriaLabelConfig = useMemo(
    () => ({ ...defaultAriaLabelConfig, ...(props.ariaLabelConfig ?? {}) }),
    [props.ariaLabelConfig],
  );

  // Sync store options from props
  useEffect(() => {
    store.optionsStore.setState({
      nodeTypes: mergedNodeTypes,
      edgeTypes: mergedEdgeTypes,
      defaultEdgeOptions: props.defaultEdgeOptions,
      defaultMarkerColor: props.defaultMarkerColor,
      hasDefaultNodes: props.defaultNodes !== undefined && props.nodes === undefined,
      hasDefaultEdges: props.defaultEdges !== undefined && props.edges === undefined,
      minZoom: props.minZoom ?? 0.5,
      maxZoom: props.maxZoom ?? 2,
      translateExtent: props.translateExtent ?? infiniteExtent,
      nodeExtent: props.nodeExtent ?? infiniteExtent,
      nodeOrigin: props.nodeOrigin ?? DEFAULT_NODE_ORIGIN,
      snapToGrid: props.snapToGrid ?? false,
      snapGrid: props.snapGrid ?? DEFAULT_SNAP_GRID,
      nodesDraggable: props.nodesDraggable ?? true,
      nodesConnectable: props.nodesConnectable ?? true,
      nodesFocusable: props.nodesFocusable ?? true,
      edgesFocusable: props.edgesFocusable ?? true,
      edgesReconnectable: props.edgesReconnectable ?? Boolean(props.onReconnect),
      elementsSelectable: props.elementsSelectable ?? true,
      selectNodesOnDrag: props.selectNodesOnDrag ?? true,
      elevateNodesOnSelect: props.elevateNodesOnSelect ?? true,
      elevateEdgesOnSelect: props.elevateEdgesOnSelect ?? false,
      zIndexMode: props.zIndexMode ?? 'basic',
      onlyRenderVisibleElements: props.onlyRenderVisibleElements ?? false,
      autoPanOnConnect: props.autoPanOnConnect ?? true,
      autoPanOnNodeDrag: props.autoPanOnNodeDrag ?? true,
      autoPanSpeed: props.autoPanSpeed ?? 15,
      nodeDragThreshold: props.nodeDragThreshold ?? 1,
      paneDragThreshold: props.paneDragThreshold ?? 0,
      connectionRadius: props.connectionRadius ?? 20,
      connectionDragThreshold: props.connectionDragThreshold ?? 1,
      connectionMode: props.connectionMode ?? ConnectionMode.Strict,
      connectionLineType: props.connectionLineType ?? ConnectionLineType.Bezier,
      connectionLineComponent: props.connectionLineComponent,
      connectOnClick: props.connectOnClick ?? true,
      reconnectRadius: props.reconnectRadius ?? 10,
      panOnDrag: props.panOnDrag ?? true,
      panOnScroll: props.panOnScroll ?? false,
      panOnScrollMode: props.panOnScrollMode ?? PanOnScrollMode.Free,
      panOnScrollSpeed: props.panOnScrollSpeed ?? 0.5,
      preventScrolling: props.preventScrolling ?? true,
      zoomOnScroll: props.zoomOnScroll ?? true,
      zoomOnPinch: props.zoomOnPinch ?? true,
      zoomOnDoubleClick: props.zoomOnDoubleClick ?? true,
      selectionOnDrag: props.selectionOnDrag ?? false,
      selectionMode: props.selectionMode ?? SelectionMode.Partial,
      disableKeyboardA11y: props.disableKeyboardA11y ?? false,
      noDragClassName: props.noDragClassName ?? 'nodrag',
      noWheelClassName: props.noWheelClassName ?? 'nowheel',
      noPanClassName: props.noPanClassName ?? 'nopan',
      ariaLabelConfig: mergedAriaLabelConfig,
      fitViewOnInit: props.fitView ?? false,
      fitViewOptions: props.fitViewOptions,
      onNodesChange: props.onNodesChange ?? null,
      onEdgesChange: props.onEdgesChange ?? null,
      onConnect: props.onConnect,
      onConnectStart: props.onConnectStart,
      onConnectEnd: props.onConnectEnd,
      onClickConnectStart: props.onClickConnectStart,
      onClickConnectEnd: props.onClickConnectEnd,
      onReconnect: props.onReconnect,
      onReconnectStart: props.onReconnectStart,
      onReconnectEnd: props.onReconnectEnd,
      onNodesDelete: props.onNodesDelete,
      onEdgesDelete: props.onEdgesDelete,
      onDelete: props.onDelete,
      onBeforeDelete: props.onBeforeDelete,
      onNodeClick: props.onNodeClick,
      onNodeDoubleClick: props.onNodeDoubleClick,
      onNodeMouseEnter: props.onNodeMouseEnter,
      onNodeMouseLeave: props.onNodeMouseLeave,
      onNodeContextMenu: props.onNodeContextMenu,
      onNodeDragStart: props.onNodeDragStart,
      onNodeDrag: props.onNodeDrag,
      onNodeDragStop: props.onNodeDragStop,
      onSelectionDragStart: props.onSelectionDragStart,
      onSelectionDrag: props.onSelectionDrag,
      onSelectionDragStop: props.onSelectionDragStop,
      onEdgeClick: props.onEdgeClick,
      onEdgeDoubleClick: props.onEdgeDoubleClick,
      onEdgeMouseEnter: props.onEdgeMouseEnter,
      onEdgeMouseLeave: props.onEdgeMouseLeave,
      onEdgeContextMenu: props.onEdgeContextMenu,
      onMoveStart: props.onMoveStart,
      onMove: props.onMove,
      onMoveEnd: props.onMoveEnd,
      onViewportChange: props.onViewportChange,
      onError: props.onError,
      isValidConnection: props.isValidConnection,
    });
    store.syncEngineOptions();
  });

  // Sync controlled/default nodes & edges into Rust engine
  useEffect(() => {
    if (props.nodes !== undefined) {
      store.setNodes(props.nodes);
    } else if (props.defaultNodes !== undefined && store.nodesStore.getState().version === 0) {
      store.setNodes(props.defaultNodes);
    }
  }, [props.nodes, props.defaultNodes, store]);

  useEffect(() => {
    if (props.edges !== undefined) {
      store.setEdges(props.edges);
    } else if (props.defaultEdges !== undefined && store.edgesStore.getState().version === 0) {
      store.setEdges(props.defaultEdges);
    }
  }, [props.edges, props.defaultEdges, store]);

  // Mount DOM refs and zero-D3 WasmPanZoom controller
  useEffect(() => {
    const root = rootRef.current;
    const pane = paneRef.current;
    if (!root || !pane) {
      return;
    }
    const pz = new WasmPanZoom(pane, store.engine);
    if (props.defaultViewport) {
      const vp = store.engine.setViewport(props.defaultViewport) as { x: number; y: number; zoom: number };
      store.setViewportState(vp);
    }
    store.optionsStore.setState({ domNode: root, paneNode: pane, panZoom: pz });

    if (typeof ResizeObserver !== 'undefined') {
      const ro = new ResizeObserver((entries) => {
        const entry = entries[0];
        if (entry?.contentRect) {
          store.viewportStore.setState({
            width: entry.contentRect.width,
            height: entry.contentRect.height,
          });
          store.engine.setViewportSize(entry.contentRect.width, entry.contentRect.height);
          if (store.optionsStore.getState().onlyRenderVisibleElements) {
            store.refreshVisibility();
          }
        }
      });
      ro.observe(pane);
      return () => {
        ro.disconnect();
        pz.destroy();
        store.optionsStore.setState({ panZoom: null });
      };
    }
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
    pz.update({
      noWheelClassName: props.noWheelClassName ?? 'nowheel',
      noPanClassName: props.noPanClassName ?? 'nopan',
      userSelectionActive: userSelectionActive || selectionActive,
      panOnScroll: props.panOnScroll ?? false,
      panOnDrag: panKeyPressed ? true : selectionActive ? false : (props.panOnDrag ?? true),
      panOnScrollMode: props.panOnScrollMode ?? PanOnScrollMode.Free,
      panOnScrollSpeed: props.panOnScrollSpeed ?? 0.5,
      preventScrolling: props.preventScrolling ?? true,
      zoomOnPinch: props.zoomOnPinch ?? true,
      zoomOnScroll: props.zoomOnScroll ?? true,
      zoomOnDoubleClick: props.zoomOnDoubleClick ?? true,
      panActivationKeyPressed: panKeyPressed,
      zoomActivationKeyPressed: zoomKeyPressed,
      connectionInProgress,
      paneDragThreshold: props.paneDragThreshold ?? 0,
      lib: 'wasm',
      onViewportChange: (vp) => store.setViewportState(vp),
      onDraggingChange: (dragging) => store.viewportStore.setState({ paneDragging: dragging }),
      onPanZoomStart: (e, vp) => store.optionsStore.getState().onMoveStart?.(e, vp),
      onPanZoom: (e, vp) => store.optionsStore.getState().onMove?.(e, vp),
      onPanZoomEnd: (e, vp) => store.optionsStore.getState().onMoveEnd?.(e, vp),
      onPaneContextMenu: (e) => props.onPaneContextMenu?.(e),
    });
  });

  // Sync controlled viewport prop
  useEffect(() => {
    if (props.viewport) {
      const vp = store.engine.setViewport(props.viewport) as { x: number; y: number; zoom: number };
      store.viewportStore.setState({ viewport: vp, transform: [vp.x, vp.y, vp.zoom] });
    }
  }, [props.viewport?.x, props.viewport?.y, props.viewport?.zoom, store]);

  // Fire onInit once panZoom is ready
  useEffect(() => {
    if (!initCalledRef.current && instance.viewportInitialized && props.onInit) {
      initCalledRef.current = true;
      props.onInit(instance);
    }
  }, [instance, props.onInit]);

  // Box selection handlers
  const onPanePointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!selectionActive || e.button !== 0 || e.target !== paneRef.current) {
      return;
    }
    const rect = paneRef.current.getBoundingClientRect();
    const startX = e.clientX - rect.left;
    const startY = e.clientY - rect.top;
    selectionStartRef.current = { startX, startY, rect };
    store.selectionStore.setState({
      userSelectionActive: true,
      userSelectionRect: { x: startX, y: startY, width: 0, height: 0, startX, startY },
    });
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const onPanePointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    const start = selectionStartRef.current;
    if (!start) {
      return;
    }
    const x = e.clientX - start.rect.left;
    const y = e.clientY - start.rect.top;
    const selRect: SelectionRect = {
      x: Math.min(start.startX, x),
      y: Math.min(start.startY, y),
      width: Math.abs(x - start.startX),
      height: Math.abs(y - start.startY),
      startX: start.startX,
      startY: start.startY,
    };
    store.selectionStore.setState({ userSelectionRect: selRect });

    const query: Rect = { x: selRect.x, y: selRect.y, width: selRect.width, height: selRect.height };
    const ids = store.engine.getNodesInside(
      query,
      selectionMode === SelectionMode.Partial,
      true,
    ) as string[];
    store.addSelectedNodes(ids);
  };

  const onPanePointerUp = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!selectionStartRef.current) {
      return;
    }
    selectionStartRef.current = null;
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // ignore if capture was already released
    }
    store.selectionStore.setState({
      userSelectionActive: false,
      userSelectionRect: null,
    });
  };

  const onPaneClick = (e: ReactMouseEvent<HTMLDivElement>) => {
    if (e.target === paneRef.current) {
      store.unselectNodesAndEdges();
      store.connectionStore.setState({ clickStartHandle: null });
      props.onPaneClick?.(e);
    }
  };

  const onPaneContextMenu = (e: ReactMouseEvent<HTMLDivElement>) => {
    if (e.target === paneRef.current) {
      props.onPaneContextMenu?.(e);
    }
  };

  const paneClasses = [
    'wasm-flow__pane',
    'wasm-flow__container',
    panOnDrag ? 'draggable' : '',
    paneDragging ? 'dragging' : '',
    selectionActive || userSelectionActive ? 'selection' : '',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <div
      ref={rootRef}
      id={props.id}
      className={['wasm-flow', resolvedColor, props.className].filter(Boolean).join(' ')}
      style={{
        width: '100%',
        height: '100%',
        overflow: 'hidden',
        position: 'relative',
        zIndex: 0,
        ...props.style,
      }}
      data-testid="wf__wrapper"
    >
      <div className="wasm-flow__renderer wasm-flow__container">
        <div
          ref={paneRef}
          className={paneClasses}
          onPointerDown={onPanePointerDown}
          onPointerMove={onPanePointerMove}
          onPointerUp={onPanePointerUp}
          onClick={onPaneClick}
          onContextMenu={onPaneContextMenu}
        >
          <div
            className="wasm-flow__viewport wasm-flow__container"
            style={{
              transform: `translate(${transform[0]}px, ${transform[1]}px) scale(${transform[2]})`,
            }}
          >
            <EdgeRenderer />
            <ConnectionLine style={props.connectionLineStyle} />
            <div className="wasm-flow__edgelabel-renderer" />
            <NodeRenderer />
            <div className="wasm-flow__viewport-portal" />
          </div>
          <NodesSelection />
          <UserSelection />
        </div>
      </div>
      {props.children}
      <Attribution proOptions={props.proOptions} position={props.attributionPosition} />
      <A11yDescriptions />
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
      <GraphView {...props} />
    </StoreContext.Provider>
  );
}

export const ReactFlow = WasmFlow;
