import {
  applyEdgeChanges as applyEdgeChangesSystem,
  applyNodeChanges as applyNodeChangesSystem,
  ConnectionLineType,
  ConnectionMode,
  defaultAriaLabelConfig,
  EdgeChangeset,
  getConnectedEdges as getConnectedEdgesSystem,
  getIncomers as getIncomersSystem,
  getNodesBounds as getNodesBoundsSystem,
  getOutgoers as getOutgoersSystem,
  handleParentExpand,
  infiniteExtent,
  NodeChangeset,
  PanOnScrollMode,
  SelectionMode,
  WasmFlowEngine,
  type ComputedEdgeGeometry,
  type Connection,
  type ConnectionState,
  type CoordinateExtent,
  type EdgeChange,
  type FitBoundsOptions,
  type HandleType,
  type NodeChange,
  type NodeConnection,
  type ParentExpandChild,
  type Rect,
  type Viewport,
  type ViewportHelperFunctionOptions,
  type XYPosition,
} from '@wasmflow-rs/system';
import { computed, markRaw, reactive, toRaw } from 'vue';
import type {
  Edge,
  FitViewOptions,
  InternalNode,
  MeasurementBatchItem,
  Node,
  NodeLookup,
  SetCenterOptions,
  VueFlowEmits,
  VueFlowInstance,
  VueFlowProps,
  VueFlowState,
} from '../types';
import { createExtendedEventHook } from '../utils/createExtendedEventHook';
import { addEdge as addEdgeHelper, reconnectEdge as reconnectEdgeHelper } from '../utils/edges';
import { isNode } from '../utils/graph';
import { buildConnectionLookup, getNodeDimensions } from '../utils/system-helpers';

let storeIdCounter = 0;

export const idleConnection: ConnectionState<any> = {
  inProgress: false,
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
};

function createEmits<NodeType extends Node = Node, EdgeType extends Edge = Edge>(): VueFlowEmits<NodeType, EdgeType> {
  return {
    nodesInitialized: createExtendedEventHook(),
    init: createExtendedEventHook(),
    error: createExtendedEventHook(),
    nodesChange: createExtendedEventHook(),
    edgesChange: createExtendedEventHook(),
    connect: createExtendedEventHook(),
    connectStart: createExtendedEventHook(),
    connectEnd: createExtendedEventHook(),
    clickConnectStart: createExtendedEventHook(),
    clickConnectEnd: createExtendedEventHook(),
    reconnect: createExtendedEventHook(),
    reconnectStart: createExtendedEventHook(),
    reconnectEnd: createExtendedEventHook(),
    nodeClick: createExtendedEventHook(),
    nodeDoubleClick: createExtendedEventHook(),
    nodeMouseEnter: createExtendedEventHook(),
    nodeMouseMove: createExtendedEventHook(),
    nodeMouseLeave: createExtendedEventHook(),
    nodeContextMenu: createExtendedEventHook(),
    nodeDragStart: createExtendedEventHook(),
    nodeDrag: createExtendedEventHook(),
    nodeDragStop: createExtendedEventHook(),
    selectionDragStart: createExtendedEventHook(),
    selectionDrag: createExtendedEventHook(),
    selectionDragStop: createExtendedEventHook(),
    edgeClick: createExtendedEventHook(),
    edgeDoubleClick: createExtendedEventHook(),
    edgeMouseEnter: createExtendedEventHook(),
    edgeMouseMove: createExtendedEventHook(),
    edgeMouseLeave: createExtendedEventHook(),
    edgeContextMenu: createExtendedEventHook(),
    paneClick: createExtendedEventHook(),
    paneContextMenu: createExtendedEventHook(),
    paneScroll: createExtendedEventHook(),
    paneMouseEnter: createExtendedEventHook(),
    paneMouseMove: createExtendedEventHook(),
    paneMouseLeave: createExtendedEventHook(),
    moveStart: createExtendedEventHook(),
    move: createExtendedEventHook(),
    moveEnd: createExtendedEventHook(),
    viewportChange: createExtendedEventHook(),
    selectionStart: createExtendedEventHook(),
    selectionEnd: createExtendedEventHook(),
    selectionContextMenu: createExtendedEventHook(),
    selectionChange: createExtendedEventHook(),
    nodesDelete: createExtendedEventHook(),
    edgesDelete: createExtendedEventHook(),
    delete: createExtendedEventHook(),
    miniMapNodeClick: createExtendedEventHook(),
    miniMapNodeDoubleClick: createExtendedEventHook(),
    miniMapNodeMouseEnter: createExtendedEventHook(),
    miniMapNodeMouseMove: createExtendedEventHook(),
    miniMapNodeMouseLeave: createExtendedEventHook(),
  };
}

function markRawComponents<T extends Record<string, any>>(map?: T): T {
  if (!map) {
    return {} as T;
  }
  const out: Record<string, any> = {};
  for (const key of Object.keys(map)) {
    const val = map[key];
    out[key] = val && typeof val === 'object' ? markRaw(val) : val;
  }
  return out as T;
}

function preserveUnchangedRefs<T extends { id: string; data?: any }>(
  prev: T[],
  next: T[],
  mutatedDataIds: Set<string>,
): T[] {
  const prevById = new Map<string, T>();
  for (const item of prev) {
    prevById.set(item.id, item);
  }
  return next.map((item) => {
    const old = prevById.get(item.id);
    if (old && !mutatedDataIds.has(item.id) && old.data !== undefined) {
      return { ...item, data: old.data };
    }
    return item;
  });
}

function stripRaw<T>(val: T): T {
  return toRaw(val);
}

/**
 * Creates a reactive Vue 3 store + instance backed by a dedicated Rust `WasmFlowEngine`.
 * Zero Zustand, zero D3, zero `@vueuse/core`.
 */
export function createVueFlowStore<NodeType extends Node = Node, EdgeType extends Edge = Edge>(
  options: VueFlowProps<NodeType, EdgeType> = {},
): {
  state: VueFlowState<NodeType, EdgeType>;
  instance: VueFlowInstance<NodeType, EdgeType>;
} {
  const id = options.id ?? `wf-vue-${++storeIdCounter}`;
  const engine = markRaw(new WasmFlowEngine(undefined));
  const emits = createEmits<NodeType, EdgeType>();

  const initialViewport: Viewport = options.viewport ?? options.defaultViewport ?? { x: 0, y: 0, zoom: 1 };

  const state = reactive({
    id,
    engine,
    vueFlowRef: null,
    paneRef: null,
    viewportRef: null,
    panZoom: null,
    nodes: [] as NodeType[],
    edges: [] as EdgeType[],
    internalNodes: [] as InternalNode<NodeType>[],
    nodeLookup: new Map() as NodeLookup<NodeType>,
    edgeLookup: new Map<string, EdgeType>(),
    connectionLookup: new Map(),
    visibleNodeIds: [] as string[],
    visibleEdgeIds: [] as string[],
    edgeGeometries: new Map<string, ComputedEdgeGeometry>(),
    nodesInitialized: false,
    version: 0,
    edgesVersion: 0,
    nodeTypes: markRawComponents(options.nodeTypes),
    edgeTypes: markRawComponents(options.edgeTypes),
    defaultEdgeOptions: options.defaultEdgeOptions,
    defaultMarkerColor: options.defaultMarkerColor,
    viewport: { ...initialViewport },
    transform: [initialViewport.x, initialViewport.y, initialViewport.zoom] as [number, number, number],
    dimensions: { width: 0, height: 0 },
    minZoom: options.minZoom ?? 0.5,
    maxZoom: options.maxZoom ?? 2,
    translateExtent: options.translateExtent ?? infiniteExtent,
    nodeExtent: options.nodeExtent ?? infiniteExtent,
    nodeOrigin: options.nodeOrigin ?? [0, 0],
    snapToGrid: options.snapToGrid ?? false,
    snapGrid: options.snapGrid ?? [15, 15],
    nodesDraggable: options.nodesDraggable ?? true,
    nodesConnectable: options.nodesConnectable ?? true,
    nodesFocusable: options.nodesFocusable ?? true,
    edgesFocusable: options.edgesFocusable ?? true,
    edgesReconnectable: options.edgesReconnectable ?? true,
    elementsSelectable: options.elementsSelectable ?? true,
    selectNodesOnDrag: options.selectNodesOnDrag ?? true,
    elevateNodesOnSelect: options.elevateNodesOnSelect ?? true,
    elevateEdgesOnSelect: options.elevateEdgesOnSelect ?? false,
    zIndexMode: options.zIndexMode ?? 'basic',
    onlyRenderVisibleElements: options.onlyRenderVisibleElements ?? false,
    autoPanOnConnect: options.autoPanOnConnect ?? true,
    autoPanOnNodeDrag: options.autoPanOnNodeDrag ?? true,
    autoPanSpeed: options.autoPanSpeed ?? 15,
    nodeDragThreshold: options.nodeDragThreshold ?? 1,
    paneDragThreshold: options.paneDragThreshold ?? options.paneClickDistance ?? 0,
    connectionRadius: options.connectionRadius ?? 20,
    connectionDragThreshold: options.connectionDragThreshold ?? 1,
    connectionMode: options.connectionMode ?? ConnectionMode.Strict,
    connectionLineType: options.connectionLineType ?? ConnectionLineType.Bezier,
    connectionLineStyle: options.connectionLineStyle,
    connectionLineComponent: options.connectionLineComponent ? markRaw(options.connectionLineComponent as any) : undefined,
    connectOnClick: options.connectOnClick ?? true,
    reconnectRadius: options.reconnectRadius ?? 10,
    panOnDrag: options.panOnDrag ?? true,
    panOnScroll: options.panOnScroll ?? false,
    panOnScrollMode: options.panOnScrollMode ?? PanOnScrollMode.Free,
    panOnScrollSpeed: options.panOnScrollSpeed ?? 0.5,
    preventScrolling: options.preventScrolling ?? true,
    zoomOnScroll: options.zoomOnScroll ?? true,
    zoomOnPinch: options.zoomOnPinch ?? true,
    zoomOnDoubleClick: options.zoomOnDoubleClick ?? true,
    selectionOnDrag: options.selectionOnDrag ?? false,
    selectionMode: options.selectionMode ?? SelectionMode.Partial,
    selectionKeyCode: options.selectionKeyCode ?? 'Shift',
    multiSelectionKeyCode: options.multiSelectionKeyCode ?? 'Meta',
    deleteKeyCode: options.deleteKeyCode ?? 'Backspace',
    zoomActivationKeyCode: options.zoomActivationKeyCode ?? 'Meta',
    panActivationKeyCode: options.panActivationKeyCode ?? 'Space',
    panActivationKeyPressed: false,
    zoomActivationKeyPressed: false,
    disableKeyboardA11y: options.disableKeyboardA11y ?? false,
    noDragClassName: options.noDragClassName ?? 'nodrag',
    noWheelClassName: options.noWheelClassName ?? 'nowheel',
    noPanClassName: options.noPanClassName ?? 'nopan',
    ariaLabelConfig: {
      ...defaultAriaLabelConfig,
      ...(options.ariaLabelConfig ?? {}),
    },
    ariaLiveMessage: '',
    colorMode: options.colorMode ?? 'light',
    fitViewOnInit: options.fitViewOnInit ?? options.fitView ?? false,
    fitViewOptions: options.fitViewOptions,
    fitViewDone: false,
    paneDragging: false,
    userSelectionRect: null,
    userSelectionActive: false,
    multiSelectionActive: false,
    nodesSelectionActive: false,
    connection: idleConnection,
    connectionClickStartHandle: null,
    isValidConnection: options.isValidConnection,
    onBeforeDelete: options.onBeforeDelete,
    debug: options.debug ?? false,
    hideAttribution: Boolean(options.proOptions?.hideAttribution),
    autoConnect: options.autoConnect ?? false,
    applyDefault: options.applyDefault ?? true,
    hasControlledNodes: false,
    hasControlledEdges: false,
    initialized: false,
  }) as unknown as VueFlowState<NodeType, EdgeType>;

  let destroyed = false;
  let inParentExpand = false;
  let lastSelectedNodeIds = '';
  let lastSelectedEdgeIds = '';
  let wasInitialized = false;

  const toPlainNode = (n: NodeType): NodeType => {
    const raw = stripRaw(n);
    return {
      ...raw,
      position: { x: raw.position.x, y: raw.position.y },
      data: raw.data,
    };
  };

  const toPlainEdge = (e: EdgeType): EdgeType => {
    return { ...stripRaw(e) };
  };

  const stripUndefined = (obj: Record<string, unknown>): Record<string, unknown> => {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(obj)) {
      if (v !== undefined && typeof v !== 'function' && typeof v !== 'symbol') {
        out[k] = toRaw(v);
      }
    }
    return out;
  };

  const toEngineNode = (n: NodeType): Record<string, unknown> => {
    const raw = stripRaw(n);
    const out = stripUndefined({
      id: raw.id,
      position: { x: raw.position.x, y: raw.position.y },
      type: raw.type,
      measured: raw.measured ? { ...toRaw(raw.measured) } : undefined,
      width: raw.width,
      height: raw.height,
      initialWidth: raw.initialWidth,
      initialHeight: raw.initialHeight,
      parentId: raw.parentId,
      extent: raw.extent,
      expandParent: raw.expandParent,
      origin: raw.origin,
      handles: raw.handles,
      zIndex: raw.zIndex,
      selected: raw.selected,
      dragging: raw.dragging,
      draggable: raw.draggable,
      selectable: raw.selectable,
      connectable: raw.connectable,
      deletable: raw.deletable,
      hidden: raw.hidden,
      dragHandle: raw.dragHandle,
      sourcePosition: raw.sourcePosition,
      targetPosition: raw.targetPosition,
      className: raw.className,
      ariaLabel: raw.ariaLabel,
    });
    out.data = {};
    return out;
  };

  const toEngineEdge = (e: EdgeType): Record<string, unknown> => {
    const raw = stripRaw(e);
    return stripUndefined({
      id: raw.id,
      source: raw.source,
      target: raw.target,
      sourceHandle: raw.sourceHandle,
      targetHandle: raw.targetHandle,
      type: raw.type,
      animated: raw.animated,
      hidden: raw.hidden,
      deletable: raw.deletable,
      selectable: raw.selectable,
      selected: raw.selected,
      zIndex: raw.zIndex,
      ariaLabel: raw.ariaLabel ?? undefined,
      interactionWidth: raw.interactionWidth,
      markerStart: raw.markerStart,
      markerEnd: raw.markerEnd,
      reconnectable: raw.reconnectable,
      className: raw.className,
    });
  };

  const syncEngineOptions = (): void => {
    if (destroyed) {
      return;
    }
    engine.updateOptions({
      nodeOrigin: toRaw(state.nodeOrigin),
      nodeExtent: toRaw(state.nodeExtent),
      translateExtent: toRaw(state.translateExtent),
      minZoom: state.minZoom,
      maxZoom: state.maxZoom,
      elevateNodesOnSelect: state.elevateNodesOnSelect,
      elevateEdgesOnSelect: state.elevateEdgesOnSelect,
      zIndexMode: state.zIndexMode,
      connectionMode: state.connectionMode,
      snapToGrid: state.snapToGrid,
      snapGrid: toRaw(state.snapGrid),
      nodesDraggable: state.nodesDraggable,
      onlyRenderVisibleElements: state.onlyRenderVisibleElements,
      autoPanSpeed: state.autoPanSpeed,
      autoPanOnNodeDrag: state.autoPanOnNodeDrag,
      autoPanOnConnect: state.autoPanOnConnect,
      nodeDragThreshold: state.nodeDragThreshold,
      connectionRadius: state.connectionRadius,
      defaultEdgeType: state.defaultEdgeOptions?.type,
    });
  };

  const notifySelectionChangeIfNeeded = (): void => {
    const selectedNodes = state.nodes.filter((n) => n.selected);
    const selectedEdges = state.edges.filter((e) => e.selected);
    const nKey = selectedNodes.map((n) => n.id).join(',');
    const eKey = selectedEdges.map((e) => e.id).join(',');
    if (nKey === lastSelectedNodeIds && eKey === lastSelectedEdgeIds) {
      return;
    }
    lastSelectedNodeIds = nKey;
    lastSelectedEdgeIds = eKey;
    emits.selectionChange.trigger({ nodes: selectedNodes, edges: selectedEdges });
  };

  const refreshEdgeGeometries = (): void => {
    if (destroyed) {
      return;
    }
    const cull = state.onlyRenderVisibleElements;
    const visibleEdgeIds = engine.getVisibleEdgeIds(cull) as string[];
    const geomList = engine.getEdgeGeometries(cull) as ComputedEdgeGeometry[];
    const edgeGeometries = new Map<string, ComputedEdgeGeometry>();
    for (const g of geomList) {
      edgeGeometries.set(g.id, g);
    }
    state.visibleEdgeIds = visibleEdgeIds;
    state.edgeGeometries = edgeGeometries;
  };

  const refreshVisibility = (): void => {
    if (destroyed) {
      return;
    }
    const cull = state.onlyRenderVisibleElements;
    state.visibleNodeIds = engine.getVisibleNodeIds(cull) as string[];
    refreshEdgeGeometries();
  };

  const rebuildInternalNodes = (userNodes: NodeType[]): { nodesInitialized: boolean } => {
    const rawInternal = engine.getInternalNodes() as Array<Omit<InternalNode<NodeType>, 'internals'> & {
      internals: {
        positionAbsolute: XYPosition;
        z: number;
        rootParentIndex?: number;
        handleBounds?: any;
        isParent: boolean;
      };
    }>;
    const userById = new Map<string, NodeType>();
    for (const n of userNodes) {
      userById.set(n.id, n);
    }
    const internalNodes: InternalNode<NodeType>[] = [];
    const nodeLookup: NodeLookup<NodeType> = new Map();
    for (const item of rawInternal) {
      const userNode = userById.get(item.id) ?? (item as unknown as NodeType);
      const enriched: InternalNode<NodeType> = {
        ...userNode,
        ...item,
        data: userNode.data,
        label: userNode.label,
        class: userNode.class,
        style: userNode.style,
        internals: {
          ...item.internals,
          userNode,
        },
      } as InternalNode<NodeType>;
      internalNodes.push(enriched);
      nodeLookup.set(enriched.id, enriched);
    }
    state.internalNodes = internalNodes;
    state.nodeLookup = nodeLookup;
    state.visibleNodeIds = engine.getVisibleNodeIds(state.onlyRenderVisibleElements) as string[];
    const metrics = engine.getMetrics() as { nodesInitialized: boolean };
    state.nodesInitialized = metrics.nodesInitialized;
    return metrics;
  };

  const setNodes = (nodesOrUpdater: NodeType[] | ((nodes: NodeType[]) => NodeType[])): void => {
    if (destroyed) {
      return;
    }
    const nextNodes =
      typeof nodesOrUpdater === 'function' ? nodesOrUpdater(state.nodes) : nodesOrUpdater;
    const plain = nextNodes.map(toPlainNode);
    const adopt = engine.setNodes(plain.map(toEngineNode)) as { nodesInitialized: boolean };
    state.nodes = plain;
    const metrics = rebuildInternalNodes(plain);
    state.nodesInitialized = adopt.nodesInitialized ?? metrics.nodesInitialized;
    state.version += 1;
    refreshEdgeGeometries();
    notifySelectionChangeIfNeeded();

    if (state.nodesInitialized && !wasInitialized) {
      wasInitialized = true;
      emits.nodesInitialized.trigger(state.internalNodes);
    } else if (!state.nodesInitialized) {
      wasInitialized = false;
    }
  };

  const setEdges = (edgesOrUpdater: EdgeType[] | ((edges: EdgeType[]) => EdgeType[])): void => {
    if (destroyed) {
      return;
    }
    const nextEdges =
      typeof edgesOrUpdater === 'function' ? edgesOrUpdater(state.edges) : edgesOrUpdater;
    const defaults = state.defaultEdgeOptions;
    const normalized = nextEdges.map((e) => {
      const plain = toPlainEdge(e);
      return defaults ? ({ ...stripRaw(defaults), ...plain } as EdgeType) : plain;
    });
    engine.setEdges(normalized.map(toEngineEdge));
    const edgeLookup = new Map<string, EdgeType>();
    for (const e of normalized) {
      edgeLookup.set(e.id, e);
    }
    state.edges = normalized;
    state.edgeLookup = edgeLookup;
    state.connectionLookup = buildConnectionLookup(normalized as any);
    state.edgesVersion += 1;
    refreshEdgeGeometries();
    notifySelectionChangeIfNeeded();
  };

  const applyChangesWithStableData = <T extends { id: string; data?: any }>(
    changes: Array<{ id: string; type: string; item?: any }>,
    prev: T[],
    next: T[],
  ): T[] => {
    const mutated = new Set<string>();
    for (const c of changes) {
      if (c.type === 'data' || c.type === 'replace' || (c.type === 'update' && c.item && 'data' in c.item)) {
        mutated.add(c.id);
      }
    }
    return preserveUnchangedRefs(prev, next, mutated);
  };

  const emitNodeChanges = (changes: NodeChange<any>[]): void => {
    if (destroyed || !changes.length) {
      return;
    }
    const changeset = new NodeChangeset<any>(changes);
    if (state.applyDefault && !state.hasControlledNodes) {
      const prev = state.nodes.map(toPlainNode);
      const next = applyNodeChangesSystem(changes, prev as any) as NodeType[];
      setNodes(applyChangesWithStableData(changes, prev, next));
    }
    emits.nodesChange.trigger(changeset);

    if (!inParentExpand) {
      const expandChildren: ParentExpandChild[] = [];
      const seen = new Set<string>();
      for (const c of changes) {
        if (c.type !== 'position' && c.type !== 'dimensions') continue;
        if (seen.has(c.id)) continue;
        const internal = state.nodeLookup.get(c.id);
        if (!internal || !internal.expandParent || !internal.parentId) continue;
        seen.add(c.id);
        expandChildren.push({
          id: internal.id,
          parentId: internal.parentId,
          rect: {
            x: internal.internals.positionAbsolute.x,
            y: internal.internals.positionAbsolute.y,
            width: internal.measured?.width ?? internal.width ?? 0,
            height: internal.measured?.height ?? internal.height ?? 0,
          },
        });
      }
      if (expandChildren.length > 0) {
        const parentLookup = new Map<string, Map<string, InternalNode<NodeType>>>();
        for (const n of state.internalNodes) {
          if (n.parentId) {
            let children = parentLookup.get(n.parentId);
            if (!children) {
              children = new Map();
              parentLookup.set(n.parentId, children);
            }
            children.set(n.id, n);
          }
        }
        const expandChanges = handleParentExpand(
          expandChildren,
          state.nodeLookup as never,
          parentLookup as never,
          toRaw(state.nodeOrigin),
        );
        if (expandChanges.length > 0) {
          inParentExpand = true;
          try {
            emitNodeChanges(expandChanges as NodeChange<any>[]);
          } finally {
            inParentExpand = false;
          }
        }
      }
    }
  };

  const emitEdgeChanges = (changes: EdgeChange<any>[]): void => {
    if (destroyed || !changes.length) {
      return;
    }
    const changeset = new EdgeChangeset<any>(changes);
    if (state.applyDefault && !state.hasControlledEdges) {
      const prev = state.edges.map(toPlainEdge);
      const next = applyEdgeChangesSystem(changes, prev as any) as EdgeType[];
      setEdges(applyChangesWithStableData(changes, prev, next));
    }
    emits.edgesChange.trigger(changeset);
  };

  const applyNodeChanges = (changes: NodeChange<any>[] | NodeChangeset<any>): void => {
    const list = changes instanceof NodeChangeset ? changes.toArray() : changes;
    if (!list.length) {
      return;
    }
    const prev = state.nodes.map(toPlainNode);
    const next = applyNodeChangesSystem(list, prev as any) as NodeType[];
    setNodes(applyChangesWithStableData(list, prev, next));
  };

  const applyEdgeChanges = (changes: EdgeChange<any>[] | EdgeChangeset<any>): void => {
    const list = changes instanceof EdgeChangeset ? changes.toArray() : changes;
    if (!list.length) {
      return;
    }
    const prev = state.edges.map(toPlainEdge);
    const next = applyEdgeChangesSystem(list, prev as any) as EdgeType[];
    setEdges(applyChangesWithStableData(list, prev, next));
  };

  const updateNodeMeasurements = (items: MeasurementBatchItem[]): void => {
    if (destroyed || !items.length) {
      return;
    }
    const changes = engine.updateNodeMeasurements(items) as NodeChange<any>[];
    const metrics = rebuildInternalNodes(state.nodes);
    state.version += 1;
    refreshEdgeGeometries();

    if (changes.length) {
      emitNodeChanges(changes);
    }

    if (metrics.nodesInitialized && !wasInitialized) {
      wasInitialized = true;
      emits.nodesInitialized.trigger(state.internalNodes);
    }

    if (state.fitViewOnInit && !state.fitViewDone && metrics.nodesInitialized && state.panZoom) {
      state.fitViewDone = true;
      const targetVp = engine.computeFitView(toRaw(state.fitViewOptions)) as Viewport | undefined;
      if (targetVp) {
        void toRaw(state.panZoom).setViewport(targetVp, {
          duration: state.fitViewOptions?.duration,
          interpolate: state.fitViewOptions?.interpolate,
        });
      }
    }
  };

  const updateNodeInternals = (nodeIds?: string | string[]): void => {
    if (destroyed || !state.vueFlowRef) {
      return;
    }
    const ids = nodeIds === undefined ? state.nodes.map((n) => n.id) : Array.isArray(nodeIds) ? nodeIds : [nodeIds];
    const items: MeasurementBatchItem[] = [];
    const zoom = state.transform[2] || 1;
    const invZoom = zoom === 0 ? 1 : 1 / zoom;

    for (const nid of ids) {
      const el = state.vueFlowRef.querySelector(`.wasm-flow__node[data-id="${nid}"]`) as HTMLElement | null;
      if (!el) {
        continue;
      }
      const nodeBounds = el.getBoundingClientRect();
      const readHandles = (type: HandleType) => {
        const els = el.querySelectorAll(`.${type}`);
        if (!els.length) {
          return null;
        }
        return Array.from(els).map((handle) => {
          const hb = handle.getBoundingClientRect();
          return {
            id: handle.getAttribute('data-handleid') || null,
            nodeId: nid,
            position: (handle.getAttribute('data-handlepos') ?? 'bottom') as any,
            type,
            x: (hb.left - nodeBounds.left) * invZoom,
            y: (hb.top - nodeBounds.top) * invZoom,
            width: hb.width * invZoom,
            height: hb.height * invZoom,
          };
        });
      };

      items.push({
        id: nid,
        width: el.offsetWidth,
        height: el.offsetHeight,
        handleBounds: {
          source: readHandles('source'),
          target: readHandles('target'),
        },
        force: true,
      });
    }

    if (items.length) {
      updateNodeMeasurements(items);
    }
  };

  const syncViewport = (vp: Viewport): void => {
    if (destroyed) {
      return;
    }
    const next = engine.setViewport(vp) as Viewport;
    state.viewport = { ...next };
    state.transform = [next.x, next.y, next.zoom];
    if (state.onlyRenderVisibleElements) {
      refreshVisibility();
    }
  };

  const setViewport = async (vp: Viewport, opts?: ViewportHelperFunctionOptions): Promise<boolean> => {
    if (destroyed) {
      return false;
    }
    if (state.panZoom) {
      return toRaw(state.panZoom).setViewport(vp, opts);
    }
    const next = engine.setViewport(vp) as Viewport;
    state.viewport = { ...next };
    state.transform = [next.x, next.y, next.zoom];
    if (state.onlyRenderVisibleElements) {
      refreshVisibility();
    }
    emits.viewportChange.trigger(next);
    return true;
  };

  const getViewport = (): Viewport => ({ ...state.viewport });

  const panBy = (delta: XYPosition): boolean => {
    if (destroyed) {
      return false;
    }
    if (state.panZoom) {
      return toRaw(state.panZoom).panBy(delta.x, delta.y);
    }
    const res = engine.panBy(delta.x, delta.y) as { viewport: Viewport; changed: boolean };
    if (res.changed) {
      state.viewport = { ...res.viewport };
      state.transform = [res.viewport.x, res.viewport.y, res.viewport.zoom];
      if (state.onlyRenderVisibleElements) {
        refreshVisibility();
      }
      emits.viewportChange.trigger(res.viewport);
    }
    return res.changed;
  };

  const zoomTo = async (zoomLevel: number, opts?: ViewportHelperFunctionOptions): Promise<boolean> => {
    if (destroyed) {
      return false;
    }
    if (state.panZoom) {
      return toRaw(state.panZoom).zoomTo(zoomLevel, opts);
    }
    const next = engine.zoomAt(zoomLevel, state.dimensions.width / 2, state.dimensions.height / 2) as Viewport;
    return setViewport(next, opts);
  };

  const zoomIn = (opts?: ViewportHelperFunctionOptions): Promise<boolean> => {
    if (state.panZoom) {
      return toRaw(state.panZoom).zoomBy(1.2, opts);
    }
    return zoomTo(state.viewport.zoom * 1.2, opts);
  };

  const zoomOut = (opts?: ViewportHelperFunctionOptions): Promise<boolean> => {
    if (state.panZoom) {
      return toRaw(state.panZoom).zoomBy(1 / 1.2, opts);
    }
    return zoomTo(state.viewport.zoom / 1.2, opts);
  };

  const setCenter = async (x: number, y: number, opts?: SetCenterOptions): Promise<boolean> => {
    if (destroyed) {
      return false;
    }
    const vp = engine.computeSetCenter(x, y, opts?.zoom) as Viewport;
    return setViewport(vp, opts);
  };

  const fitView = async (opts?: FitViewOptions<NodeType>): Promise<boolean> => {
    if (destroyed) {
      return false;
    }
    const target = engine.computeFitView(opts ? toRaw(opts) : undefined) as Viewport | undefined;
    if (!target) {
      return false;
    }
    return setViewport(target, opts);
  };

  const fitBounds = async (bounds: Rect, opts?: FitBoundsOptions): Promise<boolean> => {
    if (destroyed) {
      return false;
    }
    const target = engine.computeFitBounds(bounds, opts?.padding) as Viewport;
    return setViewport(target, opts);
  };

  const screenToFlowCoordinate = (position: XYPosition, snapToGrid?: boolean): XYPosition => {
    const rect = state.vueFlowRef?.getBoundingClientRect();
    const x = position.x - (rect?.left ?? 0);
    const y = position.y - (rect?.top ?? 0);
    return engine.screenToFlowPosition(x, y, snapToGrid ?? state.snapToGrid) as XYPosition;
  };

  const flowToScreenCoordinate = (position: XYPosition): XYPosition => {
    const rect = state.vueFlowRef?.getBoundingClientRect();
    const pt = engine.flowToScreenPosition(position.x, position.y) as XYPosition;
    return {
      x: pt.x + (rect?.left ?? 0),
      y: pt.y + (rect?.top ?? 0),
    };
  };

  const getNode = (nid: string | undefined): NodeType | undefined => {
    if (!nid) {
      return undefined;
    }
    return state.nodes.find((n) => n.id === nid);
  };

  const getInternalNode = (nid: string | undefined): InternalNode<NodeType> | undefined => {
    if (!nid) {
      return undefined;
    }
    return state.nodeLookup.get(nid);
  };

  const getEdge = (eid: string | undefined): EdgeType | undefined => {
    if (!eid) {
      return undefined;
    }
    return state.edgeLookup.get(eid);
  };

  const addNodes = (nodesToAdd: NodeType | NodeType[]): void => {
    const list = Array.isArray(nodesToAdd) ? nodesToAdd : [nodesToAdd];
    if (!list.length) {
      return;
    }
    const existingIds = new Set(state.nodes.map((n) => n.id));
    const filtered = list.filter((n) => !existingIds.has(n.id));
    if (filtered.length) {
      emitNodeChanges(filtered.map((item) => ({ id: item.id, type: 'add', item })));
    }
  };

  const addEdges = (edgesToAdd: EdgeType | Connection | (EdgeType | Connection)[]): void => {
    const list = Array.isArray(edgesToAdd) ? edgesToAdd : [edgesToAdd];
    if (!list.length) {
      return;
    }
    let next = state.edges.map(toPlainEdge);
    const changes: EdgeChange<any>[] = [];
    for (const item of list) {
      const merged = addEdgeHelper(item as any, next as any, {
        onError: (errId, msg) => emits.error.trigger(new Error(`[${errId}] ${msg}`) as any),
      }) as EdgeType[];
      if (merged.length > next.length) {
        const added = merged[merged.length - 1];
        changes.push({ id: added.id, type: 'add', item: added });
        next = merged;
      }
    }
    if (changes.length) {
      emitEdgeChanges(changes);
    }
  };

  const updateNode = (
    nid: string,
    nodeUpdate: Partial<NodeType> | ((node: NodeType) => Partial<NodeType>),
    opts: { replace?: boolean } = {},
  ): void => {
    const current = getNode(nid);
    if (!current) {
      return;
    }
    const patch = typeof nodeUpdate === 'function' ? nodeUpdate(current) : nodeUpdate;
    const hasExplicitUndefined = Object.keys(patch).some((k) => (patch as Record<string, unknown>)[k] === undefined);
    if (opts.replace || hasExplicitUndefined) {
      const nextItem = { ...toPlainNode(current), ...patch, id: nid } as NodeType;
      if (hasExplicitUndefined) {
        for (const k of Object.keys(patch)) {
          if ((patch as Record<string, unknown>)[k] === undefined) {
            delete (nextItem as Record<string, unknown>)[k];
          }
        }
      }
      emitNodeChanges([{ id: nid, type: 'replace', item: nextItem }]);
    } else {
      emitNodeChanges([{ id: nid, type: 'update', item: patch }]);
    }
  };

  const updateNodeData = (
    nid: string,
    dataUpdate: Partial<NodeType['data']> | ((node: NodeType) => Partial<NodeType['data']>),
    opts: { replace?: boolean } = {},
  ): void => {
    const current = getNode(nid);
    if (!current) {
      return;
    }
    const data = typeof dataUpdate === 'function' ? dataUpdate(current) : dataUpdate;
    emitNodeChanges([
      opts.replace
        ? { id: nid, type: 'data', data: data as NodeType['data'], replace: true }
        : { id: nid, type: 'data', data },
    ]);
  };

  const updateEdgeData = (
    eid: string,
    dataUpdate: Partial<NonNullable<EdgeType['data']>> | ((edge: EdgeType) => Partial<NonNullable<EdgeType['data']>>),
    opts: { replace?: boolean } = {},
  ): void => {
    const current = getEdge(eid);
    if (!current) {
      return;
    }
    const data = typeof dataUpdate === 'function' ? dataUpdate(current) : dataUpdate;
    emitEdgeChanges([
      opts.replace
        ? { id: eid, type: 'data', data: data as NonNullable<EdgeType['data']>, replace: true }
        : { id: eid, type: 'data', data },
    ]);
  };

  const reconnectEdge = (
    oldEdge: EdgeType,
    newConnection: Connection,
    opts: { shouldReplaceId?: boolean } = { shouldReplaceId: true },
  ): void => {
    const next = reconnectEdgeHelper(oldEdge as any, newConnection, state.edges.map(toPlainEdge) as any, {
      shouldReplaceId: opts.shouldReplaceId ?? true,
      onError: (errId, msg) => emits.error.trigger(new Error(`[${errId}] ${msg}`) as any),
    }) as EdgeType[];
    setEdges(next);
  };

  const deleteElements = async (params: {
    nodes?: (NodeType | { id: string })[];
    edges?: (EdgeType | { id: string })[];
  }): Promise<{ deletedNodes: NodeType[]; deletedEdges: EdgeType[] }> => {
    if (destroyed) {
      return { deletedNodes: [], deletedEdges: [] };
    }
    const res = engine.deleteElements(
      (params.nodes ?? []).map((n) => n.id),
      (params.edges ?? []).map((e) => e.id),
    ) as { nodes: NodeType[]; edges: EdgeType[] };

    let nodesToDelete = res.nodes;
    let edgesToDelete = res.edges;

    if (state.onBeforeDelete && (nodesToDelete.length || edgesToDelete.length)) {
      const decision = await state.onBeforeDelete({ nodes: nodesToDelete, edges: edgesToDelete });
      if (decision === false) {
        return { deletedNodes: [], deletedEdges: [] };
      }
      if (typeof decision === 'object') {
        nodesToDelete = decision.nodes;
        edgesToDelete = decision.edges;
      }
    }

    if (edgesToDelete.length) {
      emitEdgeChanges(edgesToDelete.map((e) => ({ id: e.id, type: 'remove' })));
      emits.edgesDelete.trigger(edgesToDelete);
    }
    if (nodesToDelete.length) {
      emitNodeChanges(nodesToDelete.map((n) => ({ id: n.id, type: 'remove' })));
      emits.nodesDelete.trigger(nodesToDelete);
    }
    if (nodesToDelete.length || edgesToDelete.length) {
      emits.delete.trigger({ nodes: nodesToDelete, edges: edgesToDelete });
    }
    return { deletedNodes: nodesToDelete, deletedEdges: edgesToDelete };
  };

  const removeNodes = async (
    nodes: (NodeType | string)[],
    _removeConnectedEdges = true,
    _removeChildren = false,
  ): Promise<void> => {
    const normalized = nodes.map((n) => (typeof n === 'string' ? { id: n } : n));
    await deleteElements({ nodes: normalized });
  };

  const removeEdges = async (edges: (EdgeType | string)[]): Promise<void> => {
    const normalized = edges.map((e) => (typeof e === 'string' ? { id: e } : e));
    await deleteElements({ edges: normalized });
  };

  const addSelectedNodes = (nodes: (NodeType | string)[]): void => {
    const idSet = new Set(nodes.map((n) => (typeof n === 'string' ? n : n.id)));
    const multi = state.multiSelectionActive;
    const changes: NodeChange<any>[] = [];
    for (const node of state.nodes) {
      const shouldSelect = idSet.has(node.id);
      if (shouldSelect && !node.selected) {
        changes.push({ id: node.id, type: 'select', selected: true });
      } else if (!multi && !shouldSelect && node.selected) {
        changes.push({ id: node.id, type: 'select', selected: false });
      }
    }
    if (!multi) {
      const edgeChanges: EdgeChange<any>[] = state.edges
        .filter((e) => e.selected)
        .map((e) => ({ id: e.id, type: 'select', selected: false }));
      if (edgeChanges.length) {
        emitEdgeChanges(edgeChanges);
      }
    }
    if (changes.length) {
      emitNodeChanges(changes);
    }
    state.nodesSelectionActive = multi || idSet.size > 1;
  };

  const addSelectedEdges = (edges: (EdgeType | string)[]): void => {
    const idSet = new Set(edges.map((e) => (typeof e === 'string' ? e : e.id)));
    const multi = state.multiSelectionActive;
    const changes: EdgeChange<any>[] = [];
    for (const edge of state.edges) {
      const shouldSelect = idSet.has(edge.id);
      if (shouldSelect && !edge.selected) {
        changes.push({ id: edge.id, type: 'select', selected: true });
      } else if (!multi && !shouldSelect && edge.selected) {
        changes.push({ id: edge.id, type: 'select', selected: false });
      }
    }
    if (!multi) {
      const nodeChanges: NodeChange<any>[] = state.nodes
        .filter((n) => n.selected)
        .map((n) => ({ id: n.id, type: 'select', selected: false }));
      if (nodeChanges.length) {
        emitNodeChanges(nodeChanges);
      }
    }
    if (changes.length) {
      emitEdgeChanges(changes);
    }
  };

  const removeSelectedNodes = (nodes?: (NodeType | string)[]): void => {
    const targets = nodes
      ? new Set(nodes.map((n) => (typeof n === 'string' ? n : n.id)))
      : new Set(state.nodes.filter((n) => n.selected).map((n) => n.id));
    const changes: NodeChange<any>[] = state.nodes
      .filter((n) => targets.has(n.id) && n.selected)
      .map((n) => ({ id: n.id, type: 'select', selected: false }));
    if (changes.length) {
      emitNodeChanges(changes);
    }
    state.nodesSelectionActive = false;
  };

  const removeSelectedEdges = (edges?: (EdgeType | string)[]): void => {
    const targets = edges
      ? new Set(edges.map((e) => (typeof e === 'string' ? e : e.id)))
      : new Set(state.edges.filter((e) => e.selected).map((e) => e.id));
    const changes: EdgeChange<any>[] = state.edges
      .filter((e) => targets.has(e.id) && e.selected)
      .map((e) => ({ id: e.id, type: 'select', selected: false }));
    if (changes.length) {
      emitEdgeChanges(changes);
    }
  };

  const removeSelectedElements = (params?: { nodes?: NodeType[]; edges?: EdgeType[] }): void => {
    removeSelectedNodes(params?.nodes);
    removeSelectedEdges(params?.edges);
  };

  const getNodesBounds = (nodes?: (NodeType | InternalNode<NodeType> | string)[]): Rect => {
    const list = nodes
      ? nodes
          .map((n) => (typeof n === 'string' ? state.nodeLookup.get(n) : n))
          .filter((n): n is NodeType | InternalNode<NodeType> => Boolean(n))
      : state.internalNodes;
    if (!list.length) {
      return { x: 0, y: 0, width: 0, height: 0 };
    }
    return getNodesBoundsSystem(
      list.map((n) => {
        const plain = toPlainNode(n as NodeType);
        const internal = state.nodeLookup.get(plain.id);
        return internal
          ? {
              ...plain,
              position: internal.internals.positionAbsolute,
              measured: getNodeDimensions(internal),
            }
          : plain;
      }) as any,
      { nodeOrigin: toRaw(state.nodeOrigin) },
    );
  };

  const toRect = (nodeOrRect: NodeType | Rect): Rect => {
    if (isNode<NodeType>(nodeOrRect)) {
      const internal = state.nodeLookup.get(nodeOrRect.id);
      const dims = getNodeDimensions(internal ?? nodeOrRect);
      const pos = internal?.internals.positionAbsolute ?? nodeOrRect.position;
      return { x: pos.x, y: pos.y, width: dims.width, height: dims.height };
    }
    return nodeOrRect;
  };

  const getIntersectingNodes = (
    nodeOrRect: NodeType | Rect,
    partially = true,
    _nodes?: NodeType[],
  ): NodeType[] => {
    const rect = toRect(nodeOrRect);
    const excludeId = isNode<NodeType>(nodeOrRect) ? nodeOrRect.id : undefined;
    const ids = engine.getIntersectingNodeIds(rect, partially, excludeId) as string[];
    const idSet = new Set(ids);
    return state.nodes.filter((n) => idSet.has(n.id));
  };

  const isNodeIntersecting = (node: NodeType | Rect, area: Rect, partially = true): boolean => {
    return engine.isRectIntersecting(toRect(node), area, partially);
  };

  const setState = (patch: Partial<VueFlowProps<NodeType, EdgeType>>): void => {
    if (patch.minZoom !== undefined) state.minZoom = patch.minZoom;
    if (patch.maxZoom !== undefined) state.maxZoom = patch.maxZoom;
    if (patch.translateExtent !== undefined) state.translateExtent = patch.translateExtent;
    if (patch.nodeExtent !== undefined) state.nodeExtent = patch.nodeExtent;
    if (patch.nodeOrigin !== undefined) state.nodeOrigin = patch.nodeOrigin;
    if (patch.snapToGrid !== undefined) state.snapToGrid = patch.snapToGrid;
    if (patch.snapGrid !== undefined) state.snapGrid = patch.snapGrid;
    if (patch.nodesDraggable !== undefined) state.nodesDraggable = patch.nodesDraggable;
    if (patch.nodesConnectable !== undefined) state.nodesConnectable = patch.nodesConnectable;
    if (patch.nodesFocusable !== undefined) state.nodesFocusable = patch.nodesFocusable;
    if (patch.edgesFocusable !== undefined) state.edgesFocusable = patch.edgesFocusable;
    if (patch.edgesReconnectable !== undefined) state.edgesReconnectable = patch.edgesReconnectable;
    if (patch.elementsSelectable !== undefined) state.elementsSelectable = patch.elementsSelectable;
    if (patch.selectNodesOnDrag !== undefined) state.selectNodesOnDrag = patch.selectNodesOnDrag;
    if (patch.elevateNodesOnSelect !== undefined) state.elevateNodesOnSelect = patch.elevateNodesOnSelect;
    if (patch.elevateEdgesOnSelect !== undefined) state.elevateEdgesOnSelect = patch.elevateEdgesOnSelect;
    if (patch.zIndexMode !== undefined) state.zIndexMode = patch.zIndexMode;
    if (patch.onlyRenderVisibleElements !== undefined) state.onlyRenderVisibleElements = patch.onlyRenderVisibleElements;
    if (patch.autoPanOnConnect !== undefined) state.autoPanOnConnect = patch.autoPanOnConnect;
    if (patch.autoPanOnNodeDrag !== undefined) state.autoPanOnNodeDrag = patch.autoPanOnNodeDrag;
    if (patch.autoPanSpeed !== undefined) state.autoPanSpeed = patch.autoPanSpeed;
    if (patch.nodeDragThreshold !== undefined) state.nodeDragThreshold = patch.nodeDragThreshold;
    if (patch.paneDragThreshold !== undefined) state.paneDragThreshold = patch.paneDragThreshold;
    if (patch.paneClickDistance !== undefined) state.paneDragThreshold = patch.paneClickDistance;
    if (patch.connectionRadius !== undefined) state.connectionRadius = patch.connectionRadius;
    if (patch.connectionDragThreshold !== undefined) state.connectionDragThreshold = patch.connectionDragThreshold;
    if (patch.connectionMode !== undefined) state.connectionMode = patch.connectionMode;
    if (patch.connectionLineType !== undefined) state.connectionLineType = patch.connectionLineType;
    if (patch.connectionLineStyle !== undefined) state.connectionLineStyle = patch.connectionLineStyle;
    if (patch.connectionLineComponent !== undefined) {
      state.connectionLineComponent = patch.connectionLineComponent
        ? markRaw(patch.connectionLineComponent as any)
        : undefined;
    }
    if (patch.connectOnClick !== undefined) state.connectOnClick = patch.connectOnClick;
    if (patch.reconnectRadius !== undefined) state.reconnectRadius = patch.reconnectRadius;
    if (patch.panOnDrag !== undefined) state.panOnDrag = patch.panOnDrag;
    if (patch.panOnScroll !== undefined) state.panOnScroll = patch.panOnScroll;
    if (patch.panOnScrollMode !== undefined) state.panOnScrollMode = patch.panOnScrollMode;
    if (patch.panOnScrollSpeed !== undefined) state.panOnScrollSpeed = patch.panOnScrollSpeed;
    if (patch.preventScrolling !== undefined) state.preventScrolling = patch.preventScrolling;
    if (patch.zoomOnScroll !== undefined) state.zoomOnScroll = patch.zoomOnScroll;
    if (patch.zoomOnPinch !== undefined) state.zoomOnPinch = patch.zoomOnPinch;
    if (patch.zoomOnDoubleClick !== undefined) state.zoomOnDoubleClick = patch.zoomOnDoubleClick;
    if (patch.selectionOnDrag !== undefined) state.selectionOnDrag = patch.selectionOnDrag;
    if (patch.selectionMode !== undefined) state.selectionMode = patch.selectionMode;
    if (patch.selectionKeyCode !== undefined) state.selectionKeyCode = patch.selectionKeyCode;
    if (patch.multiSelectionKeyCode !== undefined) state.multiSelectionKeyCode = patch.multiSelectionKeyCode;
    if (patch.deleteKeyCode !== undefined) state.deleteKeyCode = patch.deleteKeyCode;
    if (patch.zoomActivationKeyCode !== undefined) state.zoomActivationKeyCode = patch.zoomActivationKeyCode;
    if (patch.panActivationKeyCode !== undefined) state.panActivationKeyCode = patch.panActivationKeyCode;
    if (patch.disableKeyboardA11y !== undefined) state.disableKeyboardA11y = patch.disableKeyboardA11y;
    if (patch.noDragClassName !== undefined) state.noDragClassName = patch.noDragClassName;
    if (patch.noWheelClassName !== undefined) state.noWheelClassName = patch.noWheelClassName;
    if (patch.noPanClassName !== undefined) state.noPanClassName = patch.noPanClassName;
    if (patch.ariaLabelConfig !== undefined) {
      state.ariaLabelConfig = { ...defaultAriaLabelConfig, ...patch.ariaLabelConfig };
    }
    if (patch.colorMode !== undefined) state.colorMode = patch.colorMode;
    if (patch.defaultEdgeOptions !== undefined) state.defaultEdgeOptions = patch.defaultEdgeOptions;
    if (patch.defaultMarkerColor !== undefined) state.defaultMarkerColor = patch.defaultMarkerColor;
    if (patch.isValidConnection !== undefined) state.isValidConnection = patch.isValidConnection;
    if (patch.onBeforeDelete !== undefined) state.onBeforeDelete = patch.onBeforeDelete;
    if (patch.fitViewOptions !== undefined) state.fitViewOptions = patch.fitViewOptions;
    if (patch.fitViewOnInit !== undefined) state.fitViewOnInit = patch.fitViewOnInit;
    if (patch.fitView !== undefined) state.fitViewOnInit = patch.fitView;
    if (patch.nodeTypes !== undefined) state.nodeTypes = markRawComponents(patch.nodeTypes);
    if (patch.edgeTypes !== undefined) state.edgeTypes = markRawComponents(patch.edgeTypes);
    if (patch.debug !== undefined) state.debug = patch.debug;
    if (patch.proOptions !== undefined) state.hideAttribution = Boolean(patch.proOptions.hideAttribution);
    if (patch.autoConnect !== undefined) state.autoConnect = patch.autoConnect;
    if (patch.applyDefault !== undefined) state.applyDefault = patch.applyDefault;
    syncEngineOptions();
    if (patch.zIndexMode !== undefined || patch.elevateNodesOnSelect !== undefined) {
      rebuildInternalNodes(state.nodes);
    }
    if (patch.onlyRenderVisibleElements !== undefined || patch.elevateEdgesOnSelect !== undefined || patch.zIndexMode !== undefined) {
      refreshVisibility();
    }
  };

  syncEngineOptions();
  if (options.viewport || options.defaultViewport) {
    syncViewport(initialViewport);
  }
  const initialNodes = options.nodes ?? options.defaultNodes;
  if (initialNodes?.length) {
    setNodes(initialNodes);
  }
  const initialEdges = options.edges ?? options.defaultEdges;
  if (initialEdges?.length) {
    setEdges(initialEdges);
  }

  const instance: VueFlowInstance<NodeType, EdgeType> = {
    id,
    engine,
    viewport: computed(() => state.viewport),
    nodes: computed(() => state.nodes),
    edges: computed(() => state.edges),
    getNodes: computed(() => state.nodes),
    getEdges: computed(() => state.edges),
    getSelectedNodes: computed(() => state.nodes.filter((n) => n.selected)),
    getSelectedEdges: computed(() => state.edges.filter((e) => e.selected)),
    areNodesInitialized: computed(() => state.nodesInitialized),
    emits,
    setNodes,
    setEdges,
    addNodes,
    addEdges,
    removeNodes,
    removeEdges,
    updateNode,
    updateNodeData,
    updateEdge: reconnectEdge,
    updateEdgeData,
    reconnectEdge,
    applyNodeChanges,
    applyEdgeChanges,
    emitNodeChanges,
    emitEdgeChanges,
    updateNodeInternals,
    updateNodeMeasurements,
    deleteElements,
    getNode,
    getInternalNode,
    findNode: getInternalNode,
    getEdge,
    findEdge: getEdge,
    getIncomers: (node) =>
      getIncomersSystem(
        typeof node === 'string' ? { id: node } : (node as any),
        state.nodes.map(toPlainNode) as any,
        state.edges.map(toPlainEdge) as any,
      ) as NodeType[],
    getOutgoers: (node) =>
      getOutgoersSystem(
        typeof node === 'string' ? { id: node } : (node as any),
        state.nodes.map(toPlainNode) as any,
        state.edges.map(toPlainEdge) as any,
      ) as NodeType[],
    getConnectedEdges: (nodeOrNodes) => {
      const list = Array.isArray(nodeOrNodes)
        ? nodeOrNodes
        : [typeof nodeOrNodes === 'string' ? { id: nodeOrNodes } : nodeOrNodes];
      return getConnectedEdgesSystem(list as any, state.edges.map(toPlainEdge) as any) as EdgeType[];
    },
    getIntersectingNodes,
    isNodeIntersecting,
    getNodesBounds,
    getNodeConnections: (params) =>
      engine.getNodeConnections(params.nodeId, params.type, params.handleId ?? undefined) as NodeConnection[],
    getHandleConnections: (params) =>
      engine.getNodeConnections(params.nodeId, params.type, params.id ?? undefined) as NodeConnection[],
    addSelectedNodes,
    addSelectedEdges,
    removeSelectedNodes,
    removeSelectedEdges,
    removeSelectedElements,
    setInteractive: (isInteractive) => {
      state.nodesDraggable = isInteractive;
      state.nodesConnectable = isInteractive;
      state.elementsSelectable = isInteractive;
      syncEngineOptions();
    },
    setViewport,
    syncViewport,
    getViewport,
    panBy,
    zoomIn,
    zoomOut,
    zoomTo,
    setCenter,
    fitView,
    fitBounds,
    screenToFlowCoordinate,
    flowToScreenCoordinate,
    project: screenToFlowCoordinate,
    updateConnection: (connection) => {
      state.connection = connection;
    },
    cancelConnection: () => {
      if (!destroyed) {
        engine.cancelConnection();
      }
      state.connection = idleConnection;
    },
    moveSelectedNodes: (dx, dy) => {
      if (destroyed) {
        return;
      }
      const changes = engine.moveSelectedNodes(dx, dy) as NodeChange<any>[];
      if (changes.length) {
        emitNodeChanges(changes);
      }
    },
    refreshVisibility,
    refreshEdgeGeometries,
    syncEngineOptions,
    setState,
    setPaneClickDistance: (distance) => {
      state.paneDragThreshold = distance;
    },
    setMinZoom: (zoom) => {
      state.minZoom = zoom;
      syncEngineOptions();
    },
    setMaxZoom: (zoom) => {
      state.maxZoom = zoom;
      syncEngineOptions();
    },
    setTranslateExtent: (extent) => {
      state.translateExtent = extent;
      syncEngineOptions();
    },
    setNodeExtent: (extent) => {
      state.nodeExtent = extent;
      syncEngineOptions();
    },
    toObject: () => ({
      nodes: state.nodes.map(toPlainNode),
      edges: state.edges.map(toPlainEdge),
      position: [state.viewport.x, state.viewport.y],
      zoom: state.viewport.zoom,
      viewport: { ...state.viewport },
    }),
    fromObject: async (obj) => {
      if (obj.nodes) setNodes(obj.nodes);
      if (obj.edges) setEdges(obj.edges);
      if (obj.viewport) {
        await setViewport(obj.viewport);
      } else if (obj.position || obj.zoom !== undefined) {
        await setViewport({
          x: obj.position?.[0] ?? state.viewport.x,
          y: obj.position?.[1] ?? state.viewport.y,
          zoom: obj.zoom ?? state.viewport.zoom,
        });
      }
    },
    onConnect: emits.connect.on,
    onConnectStart: emits.connectStart.on,
    onConnectEnd: emits.connectEnd.on,
    onClickConnectStart: emits.clickConnectStart.on,
    onClickConnectEnd: emits.clickConnectEnd.on,
    onReconnect: emits.reconnect.on,
    onReconnectStart: emits.reconnectStart.on,
    onReconnectEnd: emits.reconnectEnd.on,
    onNodesChange: emits.nodesChange.on,
    onEdgesChange: emits.edgesChange.on,
    onNodeClick: emits.nodeClick.on,
    onNodeDoubleClick: emits.nodeDoubleClick.on,
    onNodeMouseEnter: emits.nodeMouseEnter.on,
    onNodeMouseMove: emits.nodeMouseMove.on,
    onNodeMouseLeave: emits.nodeMouseLeave.on,
    onNodeContextMenu: emits.nodeContextMenu.on,
    onNodeDragStart: emits.nodeDragStart.on,
    onNodeDrag: emits.nodeDrag.on,
    onNodeDragStop: emits.nodeDragStop.on,
    onEdgeClick: emits.edgeClick.on,
    onEdgeDoubleClick: emits.edgeDoubleClick.on,
    onEdgeMouseEnter: emits.edgeMouseEnter.on,
    onEdgeMouseMove: emits.edgeMouseMove.on,
    onEdgeMouseLeave: emits.edgeMouseLeave.on,
    onEdgeContextMenu: emits.edgeContextMenu.on,
    onPaneClick: emits.paneClick.on,
    onPaneContextMenu: emits.paneContextMenu.on,
    onPaneScroll: emits.paneScroll.on,
    onPaneMouseEnter: emits.paneMouseEnter.on,
    onPaneMouseMove: emits.paneMouseMove.on,
    onPaneMouseLeave: emits.paneMouseLeave.on,
    onMoveStart: emits.moveStart.on,
    onMove: emits.move.on,
    onMoveEnd: emits.moveEnd.on,
    onViewportChange: emits.viewportChange.on,
    onSelectionStart: emits.selectionStart.on,
    onSelectionEnd: emits.selectionEnd.on,
    onSelectionContextMenu: emits.selectionContextMenu.on,
    onSelectionChange: emits.selectionChange.on,
    onNodesDelete: emits.nodesDelete.on,
    onEdgesDelete: emits.edgesDelete.on,
    onDelete: emits.delete.on,
    onNodesInitialized: emits.nodesInitialized.on,
    onInit: emits.init.on,
    onError: emits.error.on,
    destroy: () => {
      if (destroyed) {
        return;
      }
      destroyed = true;
      state.panZoom?.destroy();
      state.panZoom = null;
      for (const hook of Object.values(emits)) {
        hook.clear();
      }
      engine.free();
    },
  };

  return { state, instance };
}
