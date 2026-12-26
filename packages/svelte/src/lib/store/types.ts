import type {
  AriaLabelConfig,
  ComputedEdgeGeometry,
  Connection,
  ConnectionLineType,
  ConnectionMode,
  CoordinateExtent,
  EdgeBase,
  HandleBounds,
  HandleType,
  NodeBase,
  NodeConnection,
  NodeOrigin,
  OnConnect,
  OnConnectEnd,
  OnConnectStart,
  OnMove,
  OnMoveEnd,
  OnMoveStart,
  OnReconnect,
  PanOnScrollMode,
  Rect,
  SelectionMode,
  SelectionRect,
  SetCenterOptions,
  SnapGrid,
  Viewport,
  ViewportHelperFunctionOptions,
  WasmFlowEngine,
  WasmPanZoom,
  XYPosition,
  ZIndexMode,
} from '@wasmflow-rs/system';

import type {
  DefaultEdgeOptions,
  Edge,
  EdgeChangeFor,
  EdgeEvents,
  EdgeTypes,
  FitViewOptions,
  InternalNode,
  IsValidConnection,
  Node,
  NodeChangeFor,
  NodeEvents,
  NodeSelectionEvents,
  NodeTypes,
  OnBeforeConnect,
  OnBeforeDelete,
  OnBeforeReconnect,
  OnDelete,
  OnEdgesChange,
  OnNodesChange,
  OnReconnectEnd,
  OnReconnectStart,
  OnSelectionChange,
  OnSelectionDrag,
  PaneEvents,
  ProOptions,
} from '../types/index.js';
import type { Component } from 'svelte';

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

export type InternalNodeUpdate = {
  id: string;
  nodeElement: HTMLElement;
  force?: boolean;
};

export type SvelteFlowStore<
  NodeType extends Node = Node,
  EdgeType extends Edge = Edge,
> = NodeEvents<NodeType> &
  NodeSelectionEvents<NodeType> &
  EdgeEvents<EdgeType> &
  PaneEvents & {
    readonly engine: WasmFlowEngine;
    readonly flowId: string;
    nodes: NodeType[];
    edges: EdgeType[];
    internalNodes: InternalNode<NodeType>[];
    nodeLookup: Map<string, InternalNode<NodeType>>;
    edgeLookup: Map<string, EdgeType>;
    visibleNodeIds: string[];
    visibleEdgeIds: string[];
    edgeGeometries: Map<string, ComputedEdgeGeometry>;
    viewport: Viewport;
    width: number;
    height: number;
    domNode: HTMLDivElement | null;
    paneNode: HTMLDivElement | null;
    panZoom: WasmPanZoom | null;
    nodeTypes: NodeTypes;
    edgeTypes: EdgeTypes;
    defaultEdgeOptions?: DefaultEdgeOptions;
    defaultMarkerColor?: string | null;
    minZoom: number;
    maxZoom: number;
    translateExtent: CoordinateExtent;
    nodeExtent: CoordinateExtent;
    nodeOrigin: NodeOrigin;
    snapGrid: SnapGrid | undefined;
    nodesDraggable: boolean;
    nodesConnectable: boolean;
    nodesFocusable: boolean;
    edgesFocusable: boolean;
    elementsSelectable: boolean;
    selectNodesOnDrag: boolean;
    elevateNodesOnSelect: boolean;
    elevateEdgesOnSelect: boolean;
    zIndexMode: ZIndexMode;
    onlyRenderVisibleElements: boolean;
    autoPanOnConnect: boolean;
    autoPanOnNodeDrag: boolean;
    autoPanOnSelection: boolean;
    autoPanSpeed: number;
    autoPanOnNodeFocus: boolean;
    nodeDragThreshold: number;
    paneDragThreshold: number;
    connectionDragThreshold: number;
    connectionRadius: number;
    connectionMode: ConnectionMode;
    connectionLineType: ConnectionLineType;
    connectionLineComponent?: Component;
    connectionLineStyle?: string;
    connectionLineContainerStyle?: string;
    clickConnect: boolean;
    disableKeyboardA11y: boolean;
    noDragClass: string;
    noWheelClass: string;
    noPanClass: string;
    selectionMode: SelectionMode;
    selectionOnDrag: boolean;
    panOnDrag: boolean | number[];
    panOnScroll: boolean;
    panOnScrollMode: PanOnScrollMode;
    panOnScrollSpeed: number;
    preventScrolling: boolean;
    zoomOnScroll: boolean;
    zoomOnPinch: boolean;
    zoomOnDoubleClick: boolean;
    ariaLabelConfig: AriaLabelConfig;
    ariaLiveMessage: string;
    proOptions?: ProOptions;
    connection: import('@wasmflow-rs/system').ConnectionState<InternalNode<NodeType>>;
    clickStartHandle: { nodeId: string; id: string | null; type: HandleType } | null;
    selectionRect: SelectionRect | null;
    selectionRectMode: string | null;
    userSelectionActive: boolean;
    nodesSelectionActive: boolean;
    multiSelectionActive: boolean;
    panActivationKeyPressed: boolean;
    zoomActivationKeyPressed: boolean;
    selectionKeyPressed: boolean;
    dragging: boolean;
    nodesInitialized: boolean;
    viewportInitialized: boolean;
    selectionChangeHandlers: Map<symbol, OnSelectionChange<NodeType, EdgeType>>;
    isValidConnection?: IsValidConnection<EdgeType>;
    onmovestart?: OnMoveStart;
    onmove?: OnMove;
    onmoveend?: OnMoveEnd;
    onflowerror?: (id: string, message: string) => void;
    ondelete?: OnDelete<NodeType, EdgeType>;
    onbeforedelete?: OnBeforeDelete<NodeType, EdgeType>;
    onbeforeconnect?: OnBeforeConnect<EdgeType>;
    onconnect?: OnConnect;
    onconnectstart?: OnConnectStart;
    onconnectend?: OnConnectEnd<NodeType & NodeBase>;
    onreconnect?: OnReconnect<EdgeType & EdgeBase>;
    onreconnectstart?: OnReconnectStart<EdgeType>;
    onreconnectend?: OnReconnectEnd<NodeType, EdgeType>;
    onbeforereconnect?: OnBeforeReconnect<EdgeType>;
    onclickconnectstart?: OnConnectStart;
    onclickconnectend?: OnConnectEnd<NodeType & NodeBase>;
    oninit?: () => void;
    onnodeschange?: OnNodesChange<NodeType>;
    onedgeschange?: OnEdgesChange<EdgeType>;
    onselectionchange?: OnSelectionChange<NodeType, EdgeType>;
    onselectiondragstart?: OnSelectionDrag<NodeType>;
    onselectiondrag?: OnSelectionDrag<NodeType>;
    onselectiondragstop?: OnSelectionDrag<NodeType>;
    onselectionstart?: (event: PointerEvent) => void;
    onselectionend?: (event: PointerEvent) => void;
    setNodeTypes: (nodeTypes: NodeTypes) => void;
    setEdgeTypes: (edgeTypes: EdgeTypes) => void;
    setNodes: (nodes: NodeType[]) => void;
    setEdges: (edges: EdgeType[]) => void;
    setViewport: (viewport: Viewport, options?: ViewportHelperFunctionOptions) => Promise<boolean>;
    syncEngineOptions: () => void;
    queueNodeChanges: (changes: NodeChangeFor<NodeType>[]) => void;
    queueEdgeChanges: (changes: EdgeChangeFor<EdgeType>[]) => void;
    addEdge: (edge: EdgeType | Connection) => void;
    zoomIn: (options?: ViewportHelperFunctionOptions) => Promise<boolean>;
    zoomOut: (options?: ViewportHelperFunctionOptions) => Promise<boolean>;
    setZoom: (zoomLevel: number, options?: ViewportHelperFunctionOptions) => Promise<boolean>;
    setMinZoom: (minZoom: number) => void;
    setMaxZoom: (maxZoom: number) => void;
    setTranslateExtent: (extent: CoordinateExtent) => void;
    fitView: (options?: FitViewOptions<NodeType>) => Promise<boolean>;
    fitBounds: (bounds: Rect, options?: ViewportHelperFunctionOptions & { padding?: import('@wasmflow-rs/system').Padding }) => Promise<boolean>;
    setCenter: (x: number, y: number, options?: SetCenterOptions) => Promise<boolean>;
    updateNodePositions: (dragItems: import('@wasmflow-rs/system').NodeDragItem[], dragging?: boolean) => void;
    updateNodeMeasurements: (items: MeasurementBatchItem[]) => void;
    updateNodeInternals: (updates: Map<string, InternalNodeUpdate>) => void;
    refreshVisibility: () => void;
    refreshEdgeGeometries: () => void;
    unselectNodesAndEdges: (params?: { nodes?: NodeType[]; edges?: EdgeType[] }) => void;
    addSelectedNodes: (ids: string[]) => void;
    addSelectedEdges: (ids: string[]) => void;
    handleNodeSelection: (id: string, unselect?: boolean, nodeRef?: HTMLDivElement | null) => void;
    handleEdgeSelection: (id: string) => void;
    moveSelectedNodes: (direction: XYPosition, factor: number) => void;
    panBy: (delta: XYPosition) => Promise<boolean>;
    updateConnection: (state: import('@wasmflow-rs/system').ConnectionState<InternalNode<NodeType>>) => void;
    cancelConnection: () => void;
    getNodeConnections: (params: {
      nodeId: string;
      type?: HandleType;
      handleId?: string | null;
    }) => NodeConnection[];
    reset: () => void;
    destroy: () => void;
  };

export type StoreContext<
  NodeType extends Node = Node,
  EdgeType extends Edge = Edge,
> = {
  getStore: () => SvelteFlowStore<NodeType, EdgeType>;
  provider: boolean;
};

export type ProviderContext<
  NodeType extends Node = Node,
  EdgeType extends Edge = Edge,
> = StoreContext<NodeType, EdgeType> & {
  setStore: (store: SvelteFlowStore<NodeType, EdgeType> | null) => void;
};
