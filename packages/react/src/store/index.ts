import {
  applyEdgeChanges,
  applyNodeChanges,
  ConnectionLineType,
  ConnectionMode,
  defaultAriaLabelConfig,
  infiniteExtent,
  SelectionMode,
  WasmFlowEngine,
  WasmPanZoom,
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
} from '@wasmflow/system';
import type {
  ConnectionLineComponent,
  DefaultEdgeOptions,
  Edge,
  EdgeMouseHandler,
  EdgeTypes,
  FitViewOptions,
  InternalNode,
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

type Listener = () => void;

/** Minimal `useSyncExternalStore`-compatible reactive slice (zero Zustand). */
export class SignalStore<T> {
  private state: T;
  private listeners = new Set<Listener>();

  constructor(initial: T) {
    this.state = initial;
  }

  getState = (): T => this.state;

  setState = (updater: Partial<T> | ((prev: T) => T)): void => {
    let next: T;
    if (typeof updater === 'function') {
      next = (updater as (prev: T) => T)(this.state);
    } else {
      let changed = false;
      for (const key in updater) {
        if (
          Object.prototype.hasOwnProperty.call(updater, key) &&
          !Object.is(this.state[key], updater[key])
        ) {
          changed = true;
          break;
        }
      }
      if (!changed) {
        return;
      }
      next = { ...this.state, ...updater };
    }
    if (Object.is(next, this.state)) {
      return;
    }
    this.state = next;
    for (const listener of this.listeners) {
      listener();
    }
  };

  subscribe = (listener: Listener): (() => void) => {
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
};

export type SelectionSlice = {
  userSelectionRect: SelectionRect | null;
  userSelectionActive: boolean;
  multiSelectionActive: boolean;
  nodesSelectionActive: boolean;
};

export type OptionsSlice<NodeType extends Node = Node, EdgeType extends Edge = Edge> = {
  rfId: string;
  domNode: HTMLDivElement | null;
  paneNode: HTMLDivElement | null;
  panZoom: WasmPanZoom | null;
  nodeTypes: NodeTypes;
  edgeTypes: EdgeTypes;
  defaultEdgeOptions?: DefaultEdgeOptions;
  defaultMarkerColor?: string;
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
  autoPanSpeed: number;
  nodeDragThreshold: number;
  paneDragThreshold: number;
  connectionRadius: number;
  connectionDragThreshold: number;
  connectionMode: ConnectionMode;
  connectionLineType: ConnectionLineType;
  connectionLineComponent?: ConnectionLineComponent;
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
  noDragClassName: string;
  noWheelClassName: string;
  noPanClassName: string;
  ariaLabelConfig: AriaLabelConfig;
  ariaLiveMessage: string;
  fitViewOnInit: boolean;
  fitViewOptions?: FitViewOptions<NodeType>;
  fitViewDone: boolean;
  onNodesChange: OnNodesChange<NodeType> | null;
  onEdgesChange: OnEdgesChange<EdgeType> | null;
  onConnect?: OnConnect;
  onConnectStart?: OnConnectStart;
  onConnectEnd?: OnConnectEnd<NodeType>;
  onClickConnectStart?: OnConnectStart;
  onClickConnectEnd?: OnConnectEnd<NodeType>;
  onReconnect?: OnReconnect<EdgeType>;
  onReconnectStart?: (event: MouseEvent | TouchEvent | PointerEvent, edge: EdgeType, handleType: HandleType) => void;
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
  onNodeMouseLeave?: NodeMouseHandler<NodeType>;
  onNodeContextMenu?: NodeMouseHandler<NodeType>;
  onNodeDragStart?: OnNodeDrag<NodeType>;
  onNodeDrag?: OnNodeDrag<NodeType>;
  onNodeDragStop?: OnNodeDrag<NodeType>;
  onSelectionDragStart?: OnSelectionDrag<NodeType>;
  onSelectionDrag?: OnSelectionDrag<NodeType>;
  onSelectionDragStop?: OnSelectionDrag<NodeType>;
  onEdgeClick?: EdgeMouseHandler<EdgeType>;
  onEdgeDoubleClick?: EdgeMouseHandler<EdgeType>;
  onEdgeMouseEnter?: EdgeMouseHandler<EdgeType>;
  onEdgeMouseLeave?: EdgeMouseHandler<EdgeType>;
  onEdgeContextMenu?: EdgeMouseHandler<EdgeType>;
  onMoveStart?: OnMove;
  onMove?: OnMove;
  onMoveEnd?: OnMove;
  onViewportChange?: OnViewportChange;
  onError?: (id: string, message: string) => void;
  isValidConnection?: (edge: EdgeType | Connection) => boolean;
  onSelectionChangeHandlers: OnSelectionChangeFunc<NodeType, EdgeType>[];
  nodesChangeMiddlewares: Map<symbol, (changes: NodeChange<NodeType>[]) => NodeChange<NodeType>[]>;
  edgesChangeMiddlewares: Map<symbol, (changes: EdgeChange<EdgeType>[]) => EdgeChange<EdgeType>[]>;
  panActivationKeyPressed: boolean;
  zoomActivationKeyPressed: boolean;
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

/**
 * Per-flow store wrapping a single Rust `WasmFlowEngine` instance and exposing
 * fine-grained `SignalStore` slices for React `useSyncExternalStore`.
 */
export class WasmFlowStore<NodeType extends Node = Node, EdgeType extends Edge = Edge> {
  readonly engine: WasmFlowEngine;
  readonly optionsStore: SignalStore<OptionsSlice<NodeType, EdgeType>>;
  readonly nodesStore: SignalStore<NodesSlice<NodeType>>;
  readonly edgesStore: SignalStore<EdgesSlice<EdgeType>>;
  readonly viewportStore: SignalStore<ViewportSlice>;
  readonly connectionStore: SignalStore<ConnectionSlice<NodeType>>;
  readonly selectionStore: SignalStore<SelectionSlice>;
  private lastSelectedNodeIds = '';
  private lastSelectedEdgeIds = '';
  private destroyed = false;

  constructor(rfId?: string) {
    const id = rfId ?? `wf-${++storeIdCounter}`;
    this.engine = new WasmFlowEngine(undefined);

    this.optionsStore = new SignalStore<OptionsSlice<NodeType, EdgeType>>({
      rfId: id,
      domNode: null,
      paneNode: null,
      panZoom: null,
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
      autoPanSpeed: 15,
      nodeDragThreshold: 1,
      paneDragThreshold: 0,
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
      noDragClassName: 'nodrag',
      noWheelClassName: 'nowheel',
      noPanClassName: 'nopan',
      ariaLabelConfig: defaultAriaLabelConfig,
      ariaLiveMessage: '',
      fitViewOnInit: false,
      fitViewDone: false,
      onNodesChange: null,
      onEdgesChange: null,
      onSelectionChangeHandlers: [],
      nodesChangeMiddlewares: new Map(),
      edgesChangeMiddlewares: new Map(),
      panActivationKeyPressed: false,
      zoomActivationKeyPressed: false,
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
    });

    this.selectionStore = new SignalStore<SelectionSlice>({
      userSelectionRect: null,
      userSelectionActive: false,
      multiSelectionActive: false,
      nodesSelectionActive: false,
    });
  }

  syncEngineOptions(): void {
    const o = this.optionsStore.getState();
    this.engine.updateOptions({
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
    });
  }

  setNodes = (nodes: NodeType[]): void => {
    const adopt = this.engine.setNodes(nodes) as {
      nodesInitialized: boolean;
      hasSelectedNodes: boolean;
      updatedNodes: string[];
    };
    const internalNodes = this.engine.getInternalNodes() as InternalNode<NodeType>[];
    const nodeLookup = new Map<string, InternalNode<NodeType>>();
    for (const n of internalNodes) {
      nodeLookup.set(n.id, n);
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

    this.refreshEdgeGeometries();
    this.notifySelectionChangeIfNeeded();
  };

  setEdges = (edges: EdgeType[]): void => {
    const opts = this.optionsStore.getState();
    const defaults = opts.defaultEdgeOptions;
    const normalized = defaults
      ? edges.map((e) => ({ ...defaults, ...e }))
      : edges;
    this.engine.setEdges(normalized);
    const edgeLookup = new Map<string, EdgeType>();
    for (const e of normalized) {
      edgeLookup.set(e.id, e);
    }
    const cull = opts.onlyRenderVisibleElements;
    const visibleEdgeIds = this.engine.getVisibleEdgeIds(cull) as string[];
    const geomList = this.engine.getEdgeGeometries(cull) as ComputedEdgeGeometry[];
    const edgeGeometries = new Map<string, ComputedEdgeGeometry>();
    for (const g of geomList) {
      edgeGeometries.set(g.id, g);
    }

    this.edgesStore.setState((prev) => ({
      edges: normalized,
      edgeLookup,
      visibleEdgeIds,
      edgeGeometries,
      version: prev.version + 1,
    }));

    this.notifySelectionChangeIfNeeded();
  };

  refreshVisibility = (): void => {
    const cull = this.optionsStore.getState().onlyRenderVisibleElements;
    const visibleNodeIds = this.engine.getVisibleNodeIds(cull) as string[];
    this.nodesStore.setState({ visibleNodeIds });
    this.refreshEdgeGeometries();
  };

  refreshEdgeGeometries = (): void => {
    const cull = this.optionsStore.getState().onlyRenderVisibleElements;
    const visibleEdgeIds = this.engine.getVisibleEdgeIds(cull) as string[];
    const geomList = this.engine.getEdgeGeometries(cull) as ComputedEdgeGeometry[];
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

  updateNodeMeasurements = (items: MeasurementBatchItem[]): void => {
    if (!items.length) {
      return;
    }
    const changes = this.engine.updateNodeMeasurements(items) as NodeChange<NodeType>[];
    const internalNodes = this.engine.getInternalNodes() as InternalNode<NodeType>[];
    const nodeLookup = new Map<string, InternalNode<NodeType>>();
    for (const n of internalNodes) {
      nodeLookup.set(n.id, n);
    }
    const metrics = this.engine.getMetrics() as { nodesInitialized: boolean };
    const cull = this.optionsStore.getState().onlyRenderVisibleElements;
    const visibleNodeIds = this.engine.getVisibleNodeIds(cull) as string[];

    this.nodesStore.setState((prev) => ({
      ...prev,
      internalNodes,
      nodeLookup,
      visibleNodeIds,
      nodesInitialized: metrics.nodesInitialized,
      version: prev.version + 1,
    }));

    this.refreshEdgeGeometries();

    if (changes.length) {
      this.emitNodeChanges(changes);
    }

    const opts = this.optionsStore.getState();
    if (opts.fitViewOnInit && !opts.fitViewDone && metrics.nodesInitialized && opts.panZoom) {
      this.optionsStore.setState({ fitViewDone: true });
      const targetVp = this.engine.computeFitView(opts.fitViewOptions) as Viewport | undefined;
      if (targetVp) {
        void opts.panZoom.setViewport(targetVp, {
          duration: opts.fitViewOptions?.duration,
          interpolate: opts.fitViewOptions?.interpolate,
        });
      }
    }
  };

  setViewportState = (vp: Viewport): void => {
    this.viewportStore.setState({
      viewport: vp,
      transform: [vp.x, vp.y, vp.zoom],
    });
    if (this.optionsStore.getState().onlyRenderVisibleElements) {
      this.refreshVisibility();
    }
    this.optionsStore.getState().onViewportChange?.(vp);
  };

  emitNodeChanges = (changes: NodeChange<NodeType>[]): void => {
    if (!changes.length) {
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
    if (!changes.length) {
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
    this.selectionStore.setState({ nodesSelectionActive: false });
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
  };

  deleteElements = async (params: {
    nodes?: (NodeType | { id: string })[];
    edges?: (EdgeType | { id: string })[];
  }): Promise<{ deletedNodes: NodeType[]; deletedEdges: EdgeType[] }> => {
    const opts = this.optionsStore.getState();
    const res = this.engine.deleteElements(
      (params.nodes ?? []).map((n) => n.id),
      (params.edges ?? []).map((e) => e.id),
    ) as { nodes: NodeType[]; edges: EdgeType[] };

    let nodesToDelete = res.nodes;
    let edgesToDelete = res.edges;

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
    return this.engine.getNodeConnections(
      params.nodeId,
      params.type,
      params.handleId ?? undefined,
    ) as NodeConnection[];
  };

  updateConnection = (connection: ConnectionState<InternalNode<NodeType>>): void => {
    this.connectionStore.setState({ connection });
  };

  cancelConnection = (): void => {
    this.engine.cancelConnection();
    this.connectionStore.setState({ connection: idleConnection });
  };

  private notifySelectionChangeIfNeeded(): void {
    const selectedNodes = this.nodesStore.getState().nodes.filter((n) => n.selected);
    const selectedEdges = this.edgesStore.getState().edges.filter((e) => e.selected);
    const nKey = selectedNodes.map((n) => n.id).join(',');
    const eKey = selectedEdges.map((e) => e.id).join(',');
    if (nKey === this.lastSelectedNodeIds && eKey === this.lastSelectedEdgeIds) {
      return;
    }
    this.lastSelectedNodeIds = nKey;
    this.lastSelectedEdgeIds = eKey;
    const opts = this.optionsStore.getState();
    opts.onSelectionChangeHandlers.forEach((fn) => fn({ nodes: selectedNodes, edges: selectedEdges }));
  }

  destroy(): void {
    if (this.destroyed) {
      return;
    }
    this.destroyed = true;
    this.optionsStore.getState().panZoom?.destroy();
    this.engine.free();
  }
}
