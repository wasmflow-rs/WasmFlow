import {
  applyEdgeChanges,
  applyNodeChanges,
  ConnectionLineType,
  ConnectionMode,
  defaultAriaLabelConfig,
  getConnectionLookupKey,
  getDimensions,
  getHandleBounds,
  infiniteExtent,
  SelectionMode,
  WasmFlowEngine,
  WasmPanZoom,
  withResolvers,
  type AriaLabelConfig,
  type ComputedEdgeGeometry,
  type Connection,
  type ConnectionState,
  type CoordinateExtent,
  type EdgeChange,
  type HandleBounds,
  type HandleType,
  type NodeChange,
  type NodeConnection,
  type NodeOrigin,
  type OnConnect,
  type OnConnectEnd,
  type OnConnectStart,
  type OnError,
  type OnMove,
  type OnReconnect,
  type OnSelectionDrag,
  type OnViewportChange,
  type PanOnScrollMode,
  type SelectionRect,
  type SnapGrid,
  type Transform,
  type Viewport,
  type ZIndexMode,
} from '@wasmflow-rs/system';
import { PubSub } from './pubsub';
import type {
  ConnectionLineComponent,
  DefaultEdgeOptions,
  Edge,
  EdgeMouseHandler,
  EdgeTypes,
  FitViewOptions,
  InternalNode,
  InternalNodeUpdate,
  Node,
  NodeMouseHandler,
  NodeTypes,
  OnBeforeDelete,
  OnDelete,
  OnEdgesChange,
  OnEdgesDelete,
  OnNodeDrag,
  OnNodesChange,
  OnNodesDelete,
  OnSelectionChangeFunc,
} from '../types';

type Listener<T> = (state: T, prevState: T) => void;

/** Minimal `useSyncExternalStore`-compatible reactive slice (zero Zustand). */
export class SignalStore<T> {
  private state: T;
  private listeners = new Set<Listener<T>>();

  constructor(initial: T) {
    this.state = initial;
  }

  getState = (): T => this.state;

  setState = (updater: Partial<T> | ((prev: T) => T)): void => {
    const prev = this.state;
    let next: T;
    if (typeof updater === 'function') {
      next = (updater as (prev: T) => T)(prev);
    } else {
      let changed = false;
      for (const key in updater) {
        if (
          Object.prototype.hasOwnProperty.call(updater, key) &&
          !Object.is(prev[key], updater[key])
        ) {
          changed = true;
          break;
        }
      }
      if (!changed) {
        return;
      }
      next = { ...prev, ...updater };
    }
    if (Object.is(next, prev)) {
      return;
    }
    this.state = next;
    for (const listener of this.listeners) {
      listener(next, prev);
    }
  };

  subscribe = (listener: Listener<T>): (() => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };
}

export type NodesSlice<NodeType extends Node = Node> = {
  nodes: NodeType[];
  internalNodes: InternalNode<NodeType>[];
  nodeLookup: Map<string, InternalNode<NodeType>>;
  visibleNodeIds: string[];
  nodesInitialized: boolean;
  version: number;
};

export type EdgesSlice<EdgeType extends Edge = Edge> = {
  edges: EdgeType[];
  edgeLookup: Map<string, EdgeType>;
  connectionLookup: Map<string, Map<string, NodeConnection>>;
  visibleEdgeIds: string[];
  edgeGeometries: Map<string, ComputedEdgeGeometry>;
  version: number;
};

export type ViewportSlice = {
  viewport: Viewport;
  transform: Transform;
  width: number;
  height: number;
  paneDragging: boolean;
};

export type ConnectionSlice<NodeType extends Node = Node> = {
  connection: ConnectionState<InternalNode<NodeType>>;
  clickStartHandle: { nodeId: string; id: string | null; type: HandleType } | null;
  connectionClickStartHandle: { nodeId: string; id: string | null; type: HandleType } | null;
};

export type SelectionSlice = {
  userSelectionRect: SelectionRect | null;
  userSelectionActive: boolean;
  multiSelectionActive: boolean;
  nodesSelectionActive: boolean;
};

export type DeferredResolver<T> = {
  promise: Promise<T>;
  resolve: (value: T | PromiseLike<T>) => void;
  reject: (reason?: unknown) => void;
};

export type OptionsSlice<NodeType extends Node = Node, EdgeType extends Edge = Edge> = {
  rfId: string;
  domNode: HTMLDivElement | null;
  paneNode: HTMLDivElement | null;
  panZoom: WasmPanZoom | null;
  pubSub: PubSub;
  nodeTypes: NodeTypes;
  edgeTypes: EdgeTypes;
  defaultEdgeOptions?: DefaultEdgeOptions;
  defaultMarkerColor?: string | null;
  hasDefaultNodes: boolean;
  hasDefaultEdges: boolean;
  minZoom: number;
  maxZoom: number;
  translateExtent: CoordinateExtent;
  nodeExtent: CoordinateExtent;
  nodeOrigin: NodeOrigin;
  snapToGrid: boolean;
  snapGrid: SnapGrid;
  nodesDraggable: boolean;
  nodesConnectable: boolean;
  nodesFocusable: boolean;
  edgesFocusable: boolean;
  edgesReconnectable: boolean;
  elementsSelectable: boolean;
  selectNodesOnDrag: boolean;
  elevateNodesOnSelect: boolean;
  elevateEdgesOnSelect: boolean;
  zIndexMode: ZIndexMode;
  onlyRenderVisibleElements: boolean;
  autoPanOnConnect: boolean;
  autoPanOnNodeDrag: boolean;
  autoPanOnSelection: boolean;
  autoPanOnNodeFocus: boolean;
  autoPanSpeed: number;
  clickDistance: number;
  nodeDragThreshold: number;
  paneDragThreshold: number;
  connectionRadius: number;
  connectionDragThreshold: number;
  connectionMode: ConnectionMode;
  connectionLineType: ConnectionLineType;
  connectionLineComponent?: ConnectionLineComponent<NodeType>;
  connectOnClick: boolean;
  reconnectRadius: number;
  panOnDrag: boolean | number[];
  panOnScroll: boolean;
  panOnScrollMode: PanOnScrollMode;
  panOnScrollSpeed: number;
  preventScrolling: boolean;
  zoomOnScroll: boolean;
  zoomOnPinch: boolean;
  zoomOnDoubleClick: boolean;
  selectionOnDrag: boolean;
  selectionMode: SelectionMode;
  disableKeyboardA11y: boolean;
  debug: boolean;
  noDragClassName: string;
  noWheelClassName: string;
  noPanClassName: string;
  ariaLabelConfig: AriaLabelConfig;
  ariaLiveMessage: string;
  fitViewOnInit: boolean;
  fitViewQueued: boolean;
  fitViewOptions?: FitViewOptions<NodeType>;
  fitViewResolver: DeferredResolver<boolean> | null;
  fitViewDone: boolean;
  onNodesChange: OnNodesChange<NodeType> | null;
  onEdgesChange: OnEdgesChange<EdgeType> | null;
  onConnect?: OnConnect;
  onConnectStart?: OnConnectStart;
  onConnectEnd?: OnConnectEnd<NodeType>;
  onClickConnectStart?: OnConnectStart;
  onClickConnectEnd?: OnConnectEnd<NodeType>;
  onReconnect?: OnReconnect<EdgeType>;
  onReconnectStart?: (
    event: MouseEvent | TouchEvent | PointerEvent | React.MouseEvent,
    edge: EdgeType,
    handleType: HandleType,
  ) => void;
  onReconnectEnd?: (
    event: MouseEvent | TouchEvent | PointerEvent,
    edge: EdgeType,
    handleType: HandleType,
    connectionState: any,
  ) => void;
  onNodesDelete?: OnNodesDelete<NodeType>;
  onEdgesDelete?: OnEdgesDelete<EdgeType>;
  onDelete?: OnDelete<NodeType, EdgeType>;
  onBeforeDelete?: OnBeforeDelete<NodeType, EdgeType>;
  onNodeClick?: NodeMouseHandler<NodeType>;
  onNodeDoubleClick?: NodeMouseHandler<NodeType>;
  onNodeMouseEnter?: NodeMouseHandler<NodeType>;
  onNodeMouseMove?: NodeMouseHandler<NodeType>;
  onNodeMouseLeave?: NodeMouseHandler<NodeType>;
  onNodeContextMenu?: NodeMouseHandler<NodeType>;
  onNodeDragStart?: OnNodeDrag<NodeType>;
  onNodeDrag?: OnNodeDrag<NodeType>;
  onNodeDragStop?: OnNodeDrag<NodeType>;
  onSelectionDragStart?: OnSelectionDrag<NodeType>;
  onSelectionDrag?: OnSelectionDrag<NodeType>;
  onSelectionDragStop?: OnSelectionDrag<NodeType>;
  onSelectionChange?: OnSelectionChangeFunc<NodeType, EdgeType>;
  onEdgeClick?: EdgeMouseHandler<EdgeType>;
  onEdgeDoubleClick?: EdgeMouseHandler<EdgeType>;
  onEdgeMouseEnter?: EdgeMouseHandler<EdgeType>;
  onEdgeMouseMove?: EdgeMouseHandler<EdgeType>;
  onEdgeMouseLeave?: EdgeMouseHandler<EdgeType>;
  onEdgeContextMenu?: EdgeMouseHandler<EdgeType>;
  onMoveStart?: OnMove;
  onMove?: OnMove;
  onMoveEnd?: OnMove;
  onViewportChange?: OnViewportChange;
  onViewportChangeHook?: OnViewportChange;
  onViewportChangeStart?: OnViewportChange;
  onViewportChangeEnd?: OnViewportChange;
  onError?: OnError;
  isValidConnection?: (edge: EdgeType | Connection) => boolean;
  onSelectionChangeHandlers: OnSelectionChangeFunc<NodeType, EdgeType>[];
  nodesChangeMiddlewares: Map<symbol, (changes: NodeChange<NodeType>[]) => NodeChange<NodeType>[]>;
  edgesChangeMiddlewares: Map<symbol, (changes: EdgeChange<EdgeType>[]) => EdgeChange<EdgeType>[]>;
  onNodesChangeMiddlewareMap: Map<symbol, (changes: NodeChange<NodeType>[]) => NodeChange<NodeType>[]>;
  onEdgesChangeMiddlewareMap: Map<symbol, (changes: EdgeChange<EdgeType>[]) => EdgeChange<EdgeType>[]>;
  panActivationKeyPressed: boolean;
  zoomActivationKeyPressed: boolean;
  setNodes: (nodes: NodeType[]) => void;
  setEdges: (edges: EdgeType[]) => void;
  emitNodeChanges: (changes: NodeChange<NodeType>[]) => void;
  emitEdgeChanges: (changes: EdgeChange<EdgeType>[]) => void;
  updateNodeInternals: (
    updates: Map<string, InternalNodeUpdate>,
    options?: { triggerFitView?: boolean },
  ) => void;
};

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

export type MeasurementBatchItem = {
  id: string;
  width: number;
  height: number;
  handleBounds?: {
    source: HandleBounds[] | null;
    target: HandleBounds[] | null;
  };
  force?: boolean;
};

export { getConnectionLookupKey };

function addLookupEntry(
  lookup: Map<string, Map<string, NodeConnection>>,
  key: string,
  conn: NodeConnection,
): void {
  let map = lookup.get(key);
  if (!map) {
    map = new Map();
    lookup.set(key, map);
  }
  map.set(conn.edgeId, conn);
}

function buildConnectionLookup(edges: Edge[]): Map<string, Map<string, NodeConnection>> {
  const lookup = new Map<string, Map<string, NodeConnection>>();
  for (const edge of edges) {
    const conn: NodeConnection = {
      edgeId: edge.id,
      source: edge.source,
      target: edge.target,
      sourceHandle: edge.sourceHandle ?? null,
      targetHandle: edge.targetHandle ?? null,
    };
    addLookupEntry(lookup, edge.source, conn);
    addLookupEntry(lookup, `${edge.source}-source`, conn);
    if (conn.sourceHandle !== null) {
      addLookupEntry(lookup, `${edge.source}-source-${conn.sourceHandle}`, conn);
    }
    addLookupEntry(lookup, edge.target, conn);
    addLookupEntry(lookup, `${edge.target}-target`, conn);
    if (conn.targetHandle !== null) {
      addLookupEntry(lookup, `${edge.target}-target-${conn.targetHandle}`, conn);
    }
  }
  return lookup;
}

function toEngineNode(n: Node): Record<string, unknown> {
  return stripUndefined({
    id: n.id,
    position: n.position,
    type: n.type,
    measured: n.measured,
    width: n.width,
    height: n.height,
    initialWidth: n.initialWidth,
    initialHeight: n.initialHeight,
    parentId: n.parentId,
    extent: n.extent,
    expandParent: n.expandParent,
    origin: n.origin,
    zIndex: n.zIndex,
    selected: n.selected,
    dragging: n.dragging,
    draggable: n.draggable,
    selectable: n.selectable,
    connectable: n.connectable,
    deletable: n.deletable,
    hidden: n.hidden,
    dragHandle: n.dragHandle,
    sourcePosition: n.sourcePosition,
    targetPosition: n.targetPosition,
    className: n.className,
    ariaLabel: n.ariaLabel,
    data: {},
  });
}

function toEngineEdge(e: Edge): Record<string, unknown> {
  return stripUndefined({
    id: e.id,
    source: e.source,
    target: e.target,
    sourceHandle: e.sourceHandle,
    targetHandle: e.targetHandle,
    type: e.type,
    animated: e.animated,
    hidden: e.hidden,
    deletable: e.deletable,
    selectable: e.selectable,
    selected: e.selected,
    zIndex: e.zIndex,
    ariaLabel: e.ariaLabel,
    interactionWidth: e.interactionWidth,
    markerStart: e.markerStart,
    markerEnd: e.markerEnd,
    reconnectable: e.reconnectable,
    className: e.className,
  });
}

function hydrateInternalNode<NodeType extends Node>(
  inNode: InternalNode<NodeType>,
  userNode: NodeType | undefined,
): InternalNode<NodeType> {
  if (userNode) {
    inNode.data = userNode.data;
    inNode.style = userNode.style;
    inNode.className = userNode.className;
    inNode.internals.userNode = userNode;
  }
  return inNode;
}

function stripUndefined<T extends Record<string, unknown>>(obj: T): Partial<T> {
  const out: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(obj)) {
    if (value !== undefined) {
      out[key] = value;
    }
  }
  return out as Partial<T>;
}

/**
 * Per-flow store wrapping a single Rust `WasmFlowEngine` instance and exposing
 * fine-grained `SignalStore` slices + `PubSub` for React `useSyncExternalStore`.
 */
export class WasmFlowStore<NodeType extends Node = Node, EdgeType extends Edge = Edge> {
  readonly engine: WasmFlowEngine;
  readonly pubSub: PubSub;
  readonly optionsStore: SignalStore<OptionsSlice<NodeType, EdgeType>>;
  readonly nodesStore: SignalStore<NodesSlice<NodeType>>;
  readonly edgesStore: SignalStore<EdgesSlice<EdgeType>>;
  readonly viewportStore: SignalStore<ViewportSlice>;
  readonly connectionStore: SignalStore<ConnectionSlice<NodeType>>;
  readonly selectionStore: SignalStore<SelectionSlice>;
  private pendingMeasurements = new Map<string, InternalNodeUpdate>();
  private destroyed = false;

  constructor(rfId?: string) {
    const id = rfId ?? `wf-${++storeIdCounter}`;
    this.engine = new WasmFlowEngine(undefined);
    this.pubSub = new PubSub();

    const nodesChangeMiddlewares = new Map<
      symbol,
      (changes: NodeChange<NodeType>[]) => NodeChange<NodeType>[]
    >();
    const edgesChangeMiddlewares = new Map<
      symbol,
      (changes: EdgeChange<EdgeType>[]) => EdgeChange<EdgeType>[]
    >();

    this.optionsStore = new SignalStore<OptionsSlice<NodeType, EdgeType>>({
      rfId: id,
      domNode: null,
      paneNode: null,
      panZoom: null,
      pubSub: this.pubSub,
      nodeTypes: {},
      edgeTypes: {},
      hasDefaultNodes: false,
      hasDefaultEdges: false,
      minZoom: 0.5,
      maxZoom: 2,
      translateExtent: infiniteExtent,
      nodeExtent: infiniteExtent,
      nodeOrigin: [0, 0],
      snapToGrid: false,
      snapGrid: [15, 15],
      nodesDraggable: true,
      nodesConnectable: true,
      nodesFocusable: true,
      edgesFocusable: true,
      edgesReconnectable: true,
      elementsSelectable: true,
      selectNodesOnDrag: true,
      elevateNodesOnSelect: true,
      elevateEdgesOnSelect: false,
      zIndexMode: 'basic',
      onlyRenderVisibleElements: false,
      autoPanOnConnect: true,
      autoPanOnNodeDrag: true,
      autoPanOnSelection: true,
      autoPanOnNodeFocus: true,
      autoPanSpeed: 15,
      clickDistance: 0,
      nodeDragThreshold: 1,
      paneDragThreshold: 1,
      connectionRadius: 20,
      connectionDragThreshold: 1,
      connectionMode: ConnectionMode.Strict,
      connectionLineType: ConnectionLineType.Bezier,
      connectOnClick: true,
      reconnectRadius: 10,
      panOnDrag: true,
      panOnScroll: false,
      panOnScrollMode: 'free' as PanOnScrollMode,
      panOnScrollSpeed: 0.5,
      preventScrolling: true,
      zoomOnScroll: true,
      zoomOnPinch: true,
      zoomOnDoubleClick: true,
      selectionOnDrag: false,
      selectionMode: SelectionMode.Partial,
      disableKeyboardA11y: false,
      debug: false,
      noDragClassName: 'nodrag',
      noWheelClassName: 'nowheel',
      noPanClassName: 'nopan',
      ariaLabelConfig: defaultAriaLabelConfig,
      ariaLiveMessage: '',
      fitViewOnInit: false,
      fitViewQueued: false,
      fitViewResolver: null,
      fitViewDone: false,
      onNodesChange: null,
      onEdgesChange: null,
      onSelectionChangeHandlers: [],
      nodesChangeMiddlewares,
      edgesChangeMiddlewares,
      onNodesChangeMiddlewareMap: nodesChangeMiddlewares,
      onEdgesChangeMiddlewareMap: edgesChangeMiddlewares,
      panActivationKeyPressed: false,
      zoomActivationKeyPressed: false,
      setNodes: this.setNodes,
      setEdges: this.setEdges,
      emitNodeChanges: this.emitNodeChanges,
      emitEdgeChanges: this.emitEdgeChanges,
      updateNodeInternals: this.updateNodeInternals,
    });

    this.nodesStore = new SignalStore<NodesSlice<NodeType>>({
      nodes: [],
      internalNodes: [],
      nodeLookup: new Map(),
      visibleNodeIds: [],
      nodesInitialized: false,
      version: 0,
    });

    this.edgesStore = new SignalStore<EdgesSlice<EdgeType>>({
      edges: [],
      edgeLookup: new Map(),
      connectionLookup: new Map(),
      visibleEdgeIds: [],
      edgeGeometries: new Map(),
      version: 0,
    });

    this.viewportStore = new SignalStore<ViewportSlice>({
      viewport: { x: 0, y: 0, zoom: 1 },
      transform: [0, 0, 1],
      width: 0,
      height: 0,
      paneDragging: false,
    });

    this.connectionStore = new SignalStore<ConnectionSlice<NodeType>>({
      connection: idleConnection,
      clickStartHandle: null,
      connectionClickStartHandle: null,
    });

    this.selectionStore = new SignalStore<SelectionSlice>({
      userSelectionRect: null,
      userSelectionActive: false,
      multiSelectionActive: false,
      nodesSelectionActive: false,
    });
  }

  isDestroyed(): boolean {
    return this.destroyed;
  }

  syncEngineOptions(): void {
    if (this.destroyed) {
      return;
    }
    const o = this.optionsStore.getState();
    this.engine.updateOptions(
      stripUndefined({
        nodeOrigin: o.nodeOrigin,
        nodeExtent: o.nodeExtent,
        translateExtent: o.translateExtent,
        minZoom: o.minZoom,
        maxZoom: o.maxZoom,
        elevateNodesOnSelect: o.elevateNodesOnSelect,
        elevateEdgesOnSelect: o.elevateEdgesOnSelect,
        zIndexMode: o.zIndexMode,
        connectionMode: o.connectionMode,
        snapToGrid: o.snapToGrid,
        snapGrid: o.snapGrid,
        nodesDraggable: o.nodesDraggable,
        onlyRenderVisibleElements: o.onlyRenderVisibleElements,
        autoPanSpeed: o.autoPanSpeed,
        autoPanOnNodeDrag: o.autoPanOnNodeDrag,
        autoPanOnConnect: o.autoPanOnConnect,
        nodeDragThreshold: o.nodeDragThreshold,
        connectionRadius: o.connectionRadius,
        defaultEdgeType: o.defaultEdgeOptions?.type,
      }),
    );
  }

  setNodes = (nodes: NodeType[]): void => {
    if (this.destroyed) {
      return;
    }
    const prevLookup = this.nodesStore.getState().nodeLookup;
    const userNodeMap = new Map<string, NodeType>();
    for (const n of nodes) {
      userNodeMap.set(n.id, n);
    }
    const adopt = this.engine.setNodes(nodes.map(toEngineNode)) as {
      nodesInitialized: boolean;
      hasSelectedNodes: boolean;
      updatedNodes: string[];
    };
    const rawInternalNodes = this.engine.getInternalNodes() as InternalNode<NodeType>[];
    const nodeLookup = new Map<string, InternalNode<NodeType>>();
    const internalNodes = rawInternalNodes.map((inNode) => {
      const hydrated = hydrateInternalNode(inNode, userNodeMap.get(inNode.id));
      nodeLookup.set(hydrated.id, hydrated);
      return hydrated;
    });

    const changedIds = new Set<string>();
    for (const [id, nextNode] of nodeLookup) {
      const prevNode = prevLookup.get(id);
      if (
        !prevNode ||
        prevNode.internals.userNode !== nextNode.internals.userNode ||
        prevNode.internals.positionAbsolute.x !== nextNode.internals.positionAbsolute.x ||
        prevNode.internals.positionAbsolute.y !== nextNode.internals.positionAbsolute.y ||
        prevNode.internals.z !== nextNode.internals.z ||
        prevNode.measured.width !== nextNode.measured.width ||
        prevNode.measured.height !== nextNode.measured.height ||
        prevNode.selected !== nextNode.selected ||
        prevNode.hidden !== nextNode.hidden
      ) {
        changedIds.add(id);
      }
    }
    for (const id of prevLookup.keys()) {
      if (!nodeLookup.has(id)) {
        changedIds.add(id);
      }
    }

    const cull = this.optionsStore.getState().onlyRenderVisibleElements;
    const visibleNodeIds = this.engine.getVisibleNodeIds(cull) as string[];

    this.nodesStore.setState((prev) => ({
      nodes,
      internalNodes,
      nodeLookup,
      visibleNodeIds,
      nodesInitialized: adopt.nodesInitialized,
      version: prev.version + 1,
    }));

    if (changedIds.size > 0) {
      this.pubSub.publishNodes(changedIds);
    }

    this.refreshEdgeGeometries();
    this.flushQueuedFitView(adopt.nodesInitialized);
  };

  setEdges = (edges: EdgeType[]): void => {
    if (this.destroyed) {
      return;
    }
    const prevLookup = this.edgesStore.getState().edgeLookup;
    const opts = this.optionsStore.getState();
    const defaults = opts.defaultEdgeOptions;
    const normalized = defaults
      ? edges.map((e) => toEngineEdge({ ...defaults, ...e } as Edge))
      : edges.map(toEngineEdge);
    this.engine.setEdges(normalized);
    const edgeLookup = new Map<string, EdgeType>();
    for (const e of edges) {
      edgeLookup.set(e.id, e);
    }
    const connectionLookup = buildConnectionLookup(edges);

    const changedIds = new Set<string>();
    for (const [id, nextEdge] of edgeLookup) {
      const prevEdge = prevLookup.get(id);
      if (!prevEdge || prevEdge !== nextEdge) {
        changedIds.add(id);
      }
    }
    for (const id of prevLookup.keys()) {
      if (!edgeLookup.has(id)) {
        changedIds.add(id);
      }
    }

    const cull = opts.onlyRenderVisibleElements;
    const visibleEdgeIds = this.engine.getVisibleEdgeIds(cull) as string[];
    const geomList = this.engine.getEdgeGeometries(cull) as ComputedEdgeGeometry[];
    const edgeGeometries = new Map<string, ComputedEdgeGeometry>();
    for (const g of geomList) {
      edgeGeometries.set(g.id, g);
    }

    this.edgesStore.setState((prev) => ({
      edges,
      edgeLookup,
      connectionLookup,
      visibleEdgeIds,
      edgeGeometries,
      version: prev.version + 1,
    }));

    if (changedIds.size > 0) {
      this.pubSub.publishEdges(changedIds);
    }
  };

  refreshVisibility = (): void => {
    if (this.destroyed) {
      return;
    }
    const cull = this.optionsStore.getState().onlyRenderVisibleElements;
    const visibleNodeIds = this.engine.getVisibleNodeIds(cull) as string[];
    this.nodesStore.setState({ visibleNodeIds });
    this.refreshEdgeGeometries();
  };

  refreshEdgeGeometries = (): void => {
    if (this.destroyed) {
      return;
    }
    const prevEdges = this.edgesStore.getState();
    const cull = this.optionsStore.getState().onlyRenderVisibleElements;
    const visibleEdgeIds = this.engine.getVisibleEdgeIds(cull) as string[];
    const geomList = this.engine.getEdgeGeometries(cull) as ComputedEdgeGeometry[];
    if (
      prevEdges.edges.length === 0 &&
      visibleEdgeIds.length === 0 &&
      prevEdges.edgeGeometries.size === 0 &&
      geomList.length === 0
    ) {
      return;
    }
    const edgeGeometries = new Map<string, ComputedEdgeGeometry>();
    for (const g of geomList) {
      edgeGeometries.set(g.id, g);
    }
    this.edgesStore.setState((prev) => ({
      ...prev,
      visibleEdgeIds,
      edgeGeometries,
      version: prev.version + 1,
    }));
  };

  enqueueMeasurement = (update: InternalNodeUpdate): void => {
    this.pendingMeasurements.set(update.id, update);
  };

  flushPendingMeasurements = (): void => {
    if (this.destroyed || this.pendingMeasurements.size === 0) {
      return;
    }
    const batch = new Map(this.pendingMeasurements);
    this.pendingMeasurements.clear();
    this.updateNodeInternals(batch);
  };

  updateNodeInternals = (
    updates: Map<string, InternalNodeUpdate>,
    options?: { triggerFitView?: boolean },
  ): void => {
    if (this.destroyed || updates.size === 0) {
      return;
    }
    const zoom = this.viewportStore.getState().transform[2] || 1;
    const items: MeasurementBatchItem[] = [];
    for (const { id, nodeElement, force } of updates.values()) {
      const dims = getDimensions(nodeElement);
      const nodeBounds = nodeElement.getBoundingClientRect();
      items.push({
        id,
        width: dims.width,
        height: dims.height,
        handleBounds: {
          source: getHandleBounds('source', nodeElement, nodeBounds, zoom, id),
          target: getHandleBounds('target', nodeElement, nodeBounds, zoom, id),
        },
        force,
      });
    }
    this.updateNodeMeasurements(items, options);
  };

  updateNodeMeasurements = (
    items: MeasurementBatchItem[],
    options?: { triggerFitView?: boolean },
  ): void => {
    if (this.destroyed || !items.length) {
      return;
    }
    const prevNodes = this.nodesStore.getState().nodes;
    const userNodeMap = new Map<string, NodeType>();
    for (const n of prevNodes) {
      userNodeMap.set(n.id, n);
    }
    const prevLookup = this.nodesStore.getState().nodeLookup;

    const changes = this.engine.updateNodeMeasurements(items) as NodeChange<NodeType>[];
    const rawInternalNodes = this.engine.getInternalNodes() as InternalNode<NodeType>[];
    const nodeLookup = new Map<string, InternalNode<NodeType>>();
    const internalNodes = rawInternalNodes.map((inNode) => {
      const hydrated = hydrateInternalNode(inNode, userNodeMap.get(inNode.id));
      nodeLookup.set(hydrated.id, hydrated);
      return hydrated;
    });

    const changedIds = new Set<string>(items.map((item) => item.id));
    for (const [id, nextNode] of nodeLookup) {
      const prevNode = prevLookup.get(id);
      if (
        !prevNode ||
        prevNode.measured.width !== nextNode.measured.width ||
        prevNode.measured.height !== nextNode.measured.height ||
        prevNode.internals.positionAbsolute.x !== nextNode.internals.positionAbsolute.x ||
        prevNode.internals.positionAbsolute.y !== nextNode.internals.positionAbsolute.y ||
        prevNode.internals.handleBounds !== nextNode.internals.handleBounds
      ) {
        changedIds.add(id);
      }
    }

    const metrics = this.engine.getMetrics() as { nodesInitialized: boolean };
    const opts = this.optionsStore.getState();
    const canPersistMeasured = opts.hasDefaultNodes || opts.onNodesChange !== null;
    const nodesInitialized = canPersistMeasured
      ? metrics.nodesInitialized
      : prevNodes.length > 0 &&
        prevNodes.every(
          (n) => n.measured?.width !== undefined && n.measured?.height !== undefined,
        );
    const cull = opts.onlyRenderVisibleElements;
    const visibleNodeIds = this.engine.getVisibleNodeIds(cull) as string[];

    this.nodesStore.setState((prev) => ({
      ...prev,
      internalNodes,
      nodeLookup,
      visibleNodeIds,
      nodesInitialized,
      version: prev.version + 1,
    }));

    if (changedIds.size > 0) {
      this.pubSub.publishNodes(changedIds);
    }

    this.refreshEdgeGeometries();

    if (changes.length) {
      this.emitNodeChanges(changes);
    }

    if (options?.triggerFitView !== false) {
      this.flushQueuedFitView(nodesInitialized);
    }
  };

  requestFitView = (options?: FitViewOptions<NodeType>): Promise<boolean> => {
    const existingResolver = this.optionsStore.getState().fitViewResolver;
    const resolver = existingResolver ?? withResolvers<boolean>();
    this.optionsStore.setState({
      fitViewQueued: true,
      fitViewOptions: options,
      fitViewResolver: resolver,
    });
    return resolver.promise;
  };

  flushQueuedFitView = (nodesInitialized: boolean): void => {
    if (this.destroyed) {
      return;
    }
    const opts = this.optionsStore.getState();
    const shouldQueuedFit = opts.fitViewQueued;
    const shouldInitFit = opts.fitViewOnInit && !opts.fitViewDone && nodesInitialized;
    if ((!shouldQueuedFit && !shouldInitFit) || !opts.panZoom) {
      return;
    }

    const fitOptions = opts.fitViewOptions;
    const resolver = opts.fitViewResolver;

    if (shouldQueuedFit) {
      this.optionsStore.setState({ fitViewQueued: false, fitViewResolver: null });
    } else if (shouldInitFit) {
      this.optionsStore.setState({ fitViewDone: true });
    }

    let targetVp: Viewport | undefined;
    try {
      targetVp = this.engine.computeFitView(
        stripUndefined({
          padding: fitOptions?.padding,
          includeHiddenNodes: fitOptions?.includeHiddenNodes,
          minZoom: fitOptions?.minZoom,
          maxZoom: fitOptions?.maxZoom,
          nodeIds: fitOptions?.nodes?.map((n) => n.id),
        }),
      ) as Viewport | undefined;
    } catch {
      resolver?.resolve(false);
      return;
    }

    if (!targetVp) {
      resolver?.resolve(false);
      return;
    }

    const promise = opts.panZoom.setViewport(targetVp, {
      duration: fitOptions?.duration,
      interpolate: fitOptions?.interpolate,
      ease: fitOptions?.ease,
    });

    if (resolver) {
      void promise.then(
        (ok) => resolver.resolve(ok),
        () => resolver.resolve(false),
      );
    }
  };

  setViewportState = (vp: Viewport): void => {
    if (this.destroyed) {
      return;
    }
    this.viewportStore.setState({
      viewport: vp,
      transform: [vp.x, vp.y, vp.zoom],
    });
    const opts = this.optionsStore.getState();
    if (opts.onlyRenderVisibleElements) {
      this.refreshVisibility();
    }
    opts.onViewportChange?.(vp);
    opts.onViewportChangeHook?.(vp);
  };

  emitNodeChanges = (changes: NodeChange<NodeType>[]): void => {
    if (this.destroyed || !changes.length) {
      return;
    }
    const opts = this.optionsStore.getState();
    let processed = changes;
    for (const mw of opts.nodesChangeMiddlewares.values()) {
      processed = mw(processed);
    }
    if (!processed.length) {
      return;
    }
    if (opts.hasDefaultNodes) {
      const next = applyNodeChanges(processed, this.nodesStore.getState().nodes);
      this.setNodes(next);
    }
    opts.onNodesChange?.(processed);
  };

  emitEdgeChanges = (changes: EdgeChange<EdgeType>[]): void => {
    if (this.destroyed || !changes.length) {
      return;
    }
    const opts = this.optionsStore.getState();
    let processed = changes;
    for (const mw of opts.edgesChangeMiddlewares.values()) {
      processed = mw(processed);
    }
    if (!processed.length) {
      return;
    }
    if (opts.hasDefaultEdges) {
      const next = applyEdgeChanges(processed, this.edgesStore.getState().edges);
      this.setEdges(next);
    }
    opts.onEdgesChange?.(processed);
  };

  unselectNodesAndEdges = (params?: { nodes?: NodeType[]; edges?: EdgeType[] }): void => {
    const nodeList = params?.nodes ?? this.nodesStore.getState().nodes;
    const edgeList = params?.edges ?? this.edgesStore.getState().edges;
    const nodeChanges: NodeChange<NodeType>[] = nodeList
      .filter((n) => n.selected)
      .map((n) => ({ id: n.id, type: 'select', selected: false }));
    const edgeChanges: EdgeChange<EdgeType>[] = edgeList
      .filter((e) => e.selected)
      .map((e) => ({ id: e.id, type: 'select', selected: false }));
    if (nodeChanges.length) {
      this.emitNodeChanges(nodeChanges);
    }
    if (edgeChanges.length) {
      this.emitEdgeChanges(edgeChanges);
    }
    if (!params?.nodes) {
      this.selectionStore.setState({ nodesSelectionActive: false });
    }
  };

  addSelectedNodes = (nodeIds: string[]): void => {
    const idSet = new Set(nodeIds);
    const multi = this.selectionStore.getState().multiSelectionActive;
    const changes: NodeChange<NodeType>[] = [];
    for (const node of this.nodesStore.getState().nodes) {
      const shouldSelect = idSet.has(node.id);
      if (shouldSelect && !node.selected) {
        changes.push({ id: node.id, type: 'select', selected: true });
      } else if (!multi && !shouldSelect && node.selected) {
        changes.push({ id: node.id, type: 'select', selected: false });
      }
    }
    if (!multi) {
      const edgeChanges: EdgeChange<EdgeType>[] = this.edgesStore
        .getState()
        .edges.filter((e) => e.selected)
        .map((e) => ({ id: e.id, type: 'select', selected: false }));
      if (edgeChanges.length) {
        this.emitEdgeChanges(edgeChanges);
      }
    }
    if (changes.length) {
      this.emitNodeChanges(changes);
    }
    this.selectionStore.setState({
      nodesSelectionActive: multi || nodeIds.length > 1,
    });
  };

  addSelectedEdges = (edgeIds: string[]): void => {
    const idSet = new Set(edgeIds);
    const multi = this.selectionStore.getState().multiSelectionActive;
    const changes: EdgeChange<EdgeType>[] = [];
    for (const edge of this.edgesStore.getState().edges) {
      const shouldSelect = idSet.has(edge.id);
      if (shouldSelect && !edge.selected) {
        changes.push({ id: edge.id, type: 'select', selected: true });
      } else if (!multi && !shouldSelect && edge.selected) {
        changes.push({ id: edge.id, type: 'select', selected: false });
      }
    }
    if (!multi) {
      const nodeChanges: NodeChange<NodeType>[] = this.nodesStore
        .getState()
        .nodes.filter((n) => n.selected)
        .map((n) => ({ id: n.id, type: 'select', selected: false }));
      if (nodeChanges.length) {
        this.emitNodeChanges(nodeChanges);
      }
    }
    if (changes.length) {
      this.emitEdgeChanges(changes);
    }
    this.selectionStore.setState({ nodesSelectionActive: false });
  };

  deleteElements = async (params: {
    nodes?: (NodeType | { id: string })[];
    edges?: (EdgeType | { id: string })[];
  }): Promise<{ deletedNodes: NodeType[]; deletedEdges: EdgeType[] }> => {
    if (this.destroyed) {
      return { deletedNodes: [], deletedEdges: [] };
    }
    const opts = this.optionsStore.getState();
    const res = this.engine.deleteElements(
      (params.nodes ?? []).map((n) => n.id),
      (params.edges ?? []).map((e) => e.id),
    ) as { nodes: NodeType[]; edges: EdgeType[] };

    const userNodeMap = new Map(this.nodesStore.getState().nodes.map((n) => [n.id, n]));
    const userEdgeMap = new Map(this.edgesStore.getState().edges.map((e) => [e.id, e]));
    let nodesToDelete = res.nodes.map((n) => userNodeMap.get(n.id) ?? n);
    let edgesToDelete = res.edges.map((e) => userEdgeMap.get(e.id) ?? e);

    if (opts.onBeforeDelete && (nodesToDelete.length || edgesToDelete.length)) {
      const decision = await opts.onBeforeDelete({ nodes: nodesToDelete, edges: edgesToDelete });
      if (decision === false) {
        return { deletedNodes: [], deletedEdges: [] };
      }
      if (typeof decision === 'object') {
        nodesToDelete = decision.nodes;
        edgesToDelete = decision.edges;
      }
    }

    if (edgesToDelete.length) {
      this.emitEdgeChanges(edgesToDelete.map((e) => ({ id: e.id, type: 'remove' })));
      opts.onEdgesDelete?.(edgesToDelete);
    }
    if (nodesToDelete.length) {
      this.emitNodeChanges(nodesToDelete.map((n) => ({ id: n.id, type: 'remove' })));
      opts.onNodesDelete?.(nodesToDelete);
    }
    if (nodesToDelete.length || edgesToDelete.length) {
      opts.onDelete?.({ nodes: nodesToDelete, edges: edgesToDelete });
    }
    return { deletedNodes: nodesToDelete, deletedEdges: edgesToDelete };
  };

  getNodeConnections = (params: {
    nodeId: string;
    type?: HandleType;
    handleId?: string | null;
  }): NodeConnection[] => {
    if (this.destroyed) {
      return [];
    }
    return this.engine.getNodeConnections(
      params.nodeId,
      params.type,
      params.handleId ?? undefined,
    ) as NodeConnection[];
  };

  updateConnection = (connection: ConnectionState<InternalNode<NodeType>>): void => {
    const previous = this.connectionStore.getState().connection;
    this.connectionStore.setState({ connection });
    this.pubSub.publishConnection(previous, connection);
  };

  updateConnectionClickStart = (
    clickStartHandle: { nodeId: string; id: string | null; type: HandleType } | null,
  ): void => {
    this.connectionStore.setState({
      clickStartHandle,
      connectionClickStartHandle: clickStartHandle,
    });
    this.pubSub.publishConnectionClickStart();
  };

  cancelConnection = (): void => {
    if (!this.destroyed) {
      this.engine.cancelConnection();
    }
    const previous = this.connectionStore.getState().connection;
    this.connectionStore.setState({ connection: idleConnection });
    this.pubSub.publishConnection(previous, idleConnection);
  };

  destroy(): void {
    if (this.destroyed) {
      return;
    }
    this.destroyed = true;
    const resolver = this.optionsStore.getState().fitViewResolver;
    if (resolver) {
      resolver.resolve(false);
    }
    this.optionsStore.getState().panZoom?.destroy();
    this.engine.free();
  }
}

export type NodesStore<NodeType extends Node = Node> = NodesSlice<NodeType>;
export type EdgesStore<EdgeType extends Edge = Edge> = EdgesSlice<EdgeType>;
export type ViewportStore = ViewportSlice;
export type ConnectionStore<NodeType extends Node = Node> = ConnectionSlice<NodeType>;
export type SelectionStore = SelectionSlice;
export type ReactFlowStore<NodeType extends Node = Node, EdgeType extends Edge = Edge> = OptionsSlice<
  NodeType,
  EdgeType
>;
export type ReactFlowActions<NodeType extends Node = Node, EdgeType extends Edge = Edge> = {
  setNodes: (nodes: NodeType[]) => void;
  setEdges: (edges: EdgeType[]) => void;
  updateNodeInternals: (
    updates: Map<string, InternalNodeUpdate>,
    options?: { triggerFitView?: boolean },
  ) => void;
  emitNodeChanges: (changes: NodeChange<NodeType>[]) => void;
  emitEdgeChanges: (changes: EdgeChange<EdgeType>[]) => void;
  unselectNodesAndEdges: (params?: { nodes?: NodeType[]; edges?: EdgeType[] }) => void;
  addSelectedNodes: (nodeIds: string[]) => void;
  addSelectedEdges: (edgeIds: string[]) => void;
  deleteElements: (params: {
    nodes?: (NodeType | { id: string })[];
    edges?: (EdgeType | { id: string })[];
  }) => Promise<{ deletedNodes: NodeType[]; deletedEdges: EdgeType[] }>;
  updateConnection: (connection: ConnectionState<InternalNode<NodeType>>) => void;
  cancelConnection: () => void;
};
export type ReactFlowState<NodeType extends Node = Node, EdgeType extends Edge = Edge> = ReactFlowStore<
  NodeType,
  EdgeType
> &
  ReactFlowActions<NodeType, EdgeType>;
export type ReactFlowStoreApi<NodeType extends Node = Node, EdgeType extends Edge = Edge> = WasmFlowStore<
  NodeType,
  EdgeType
>;
