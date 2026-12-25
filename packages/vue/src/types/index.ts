import type {
  AriaLabelConfig,
  Box,
  ColorMode,
  ComputedEdgeGeometry,
  Connection,
  ConnectionLineType,
  ConnectionMode,
  ConnectionState,
  CoordinateExtent,
  Dimensions,
  EdgeBase,
  EdgeChange,
  EdgeChangeset,
  EdgeMarkerType,
  EdgePosition,
  FinalConnectionState,
  FitBoundsOptions,
  HandleBounds,
  HandleType,
  InternalNodeBase,
  IsValidConnection,
  KeyCode,
  NodeBase,
  NodeChange,
  NodeChangeset,
  NodeConnection,
  NodeDragItem,
  NodeOrigin,
  OnConnect,
  OnConnectEnd,
  OnConnectStart,
  OnMove,
  OnMoveEnd,
  OnMoveStart,
  OnReconnect,
  Padding,
  PanOnScrollMode,
  PanelPosition,
  Position,
  Rect,
  SelectionMode,
  SelectionRect,
  SetCenterOptions,
  SnapGrid,
  Transform,
  Viewport,
  ViewportHelperFunctionOptions,
  WasmFlowEngine,
  WasmPanZoom,
  XYPosition,
  ZIndexMode,
} from '@wasmflow/system';
import type { Component, ComputedRef, CSSProperties, Slot, VNode } from 'vue';
import type { VueFlowError } from '../utils/errors';

export type { SetCenterOptions };

export type Styles = CSSProperties;
export type ClassFunc<ElementType> = (element: ElementType) => string | undefined | void;
export type StyleFunc<ElementType> = (element: ElementType) => Styles | undefined | void;
export type MouseTouchEvent = MouseEvent | TouchEvent | PointerEvent;

export type NodeBaseCompat<NodeType extends Node = Node> = NodeBase<NodeType['data'], string | undefined>;
export type EdgeBaseCompat<EdgeType extends Edge = Edge> = EdgeBase<NonNullable<EdgeType['data']>, string | undefined>;

export type VueNodeChange<NodeType extends Node = Node> = NodeChange<any> & { id: string };
export type VueEdgeChange<EdgeType extends Edge = Edge> = EdgeChange<any> & { id: string };
export type VueConnectionState<NodeType extends InternalNode = InternalNode> =
  | {
      inProgress: true;
      isValid: boolean | null;
      from: XYPosition;
      fromHandle: HandleBounds;
      fromPosition: Position;
      fromNode: NodeType;
      to: XYPosition;
      toHandle: HandleBounds | null;
      toPosition: Position;
      toNode: NodeType | null;
      pointer: XYPosition;
    }
  | NoConnection;
export type VueFinalConnectionState<NodeType extends InternalNode = InternalNode> = Omit<
  VueConnectionState<NodeType>,
  'inProgress' | 'toPosition'
> & {
  toPosition: Position | null;
};
export type VueIsValidConnection<EdgeType extends Edge = Edge> = (edge: EdgeType | Connection) => boolean;

export type DistributivePick<T, K extends keyof any> = T extends unknown ? Pick<T, Extract<keyof T, K>> : never;

export type NoConnection = {
  inProgress: false;
  isValid: null;
  from: null;
  fromHandle: null;
  fromPosition: null;
  fromNode: null;
  to: null;
  toHandle: null;
  toPosition: null;
  toNode: null;
  pointer: null;
};

export type NodeLookup<NodeType extends Node = Node> = Map<string, InternalNode<NodeType>>;
export type EdgeLookup<EdgeType extends Edge = Edge> = Map<string, EdgeType>;
export type ConnectionLookup = Map<string, Map<string, NodeConnection>>;

export type GetViewport = () => Viewport;
export type SetViewport = (viewport: Viewport, options?: ViewportHelperFunctionOptions) => Promise<boolean>;
export type SetCenter = (x: number, y: number, options?: SetCenterOptions) => Promise<boolean>;
export type ZoomTo = (zoomLevel: number, options?: ViewportHelperFunctionOptions) => Promise<boolean>;
export type ZoomInOut = (options?: ViewportHelperFunctionOptions) => Promise<boolean>;
export type UpdateNodeInternals = (nodeIds?: string | string[]) => void;

export type FitViewOptionsBase<NodeType extends NodeBase = NodeBase> = ViewportHelperFunctionOptions & {
  padding?: Padding;
  includeHiddenNodes?: boolean;
  minZoom?: number;
  maxZoom?: number;
  nodes?: (Partial<NodeType> & { id: string })[];
};

export type FitViewOptions<NodeType extends Node = Node> = ViewportHelperFunctionOptions & {
  padding?: Padding;
  includeHiddenNodes?: boolean;
  minZoom?: number;
  maxZoom?: number;
  nodes?: (Partial<NodeType> & { id: string })[];
};
export type FitViewParams<NodeType extends Node = Node> = FitViewOptions<NodeType>;

export type AddEdgeOptions = {
  onError?: (id: string, message: string) => void;
};

export type ReconnectEdgeOptions = {
  shouldReplaceId?: boolean;
  onError?: (id: string, message: string) => void;
};

export type Node<
  Data extends Record<string, unknown> = Record<string, unknown>,
  Type extends string | undefined = string | undefined,
> = Omit<NodeBase<Data, Type>, 'style' | 'className'> & {
  class?: string | Record<string, boolean> | (string | Record<string, boolean>)[];
  className?: string;
  style?: Styles | StyleFunc<any>;
  label?: string | Component | VNode | null;
  initialized?: boolean;
};

export type GraphNode<
  Data extends Record<string, unknown> = Record<string, unknown>,
  Type extends string | undefined = string | undefined,
> = InternalNode<Node<Data, Type>>;

export type InternalNode<NodeType extends Node = Node> = Omit<
  NodeType,
  'measured'
> & {
  measured: {
    width?: number;
    height?: number;
  };
  internals: {
    positionAbsolute: XYPosition;
    z: number;
    rootParentIndex?: number;
    handleBounds?: {
      source: HandleBounds[] | null;
      target: HandleBounds[] | null;
    };
    isParent: boolean;
    userNode: NodeType;
  };
};

export type Edge<
  Data extends Record<string, unknown> = Record<string, unknown>,
  Type extends string | undefined = string | undefined,
> = Omit<EdgeBase<Data, Type>, 'style' | 'className' | 'label'> & {
  class?: string | Record<string, boolean> | (string | Record<string, boolean>)[];
  className?: string;
  style?: Styles | StyleFunc<any>;
  label?: string | Component | VNode | null;
  labelStyle?: Styles;
  labelShowBg?: boolean;
  labelBgStyle?: Styles;
  labelBgPadding?: [number, number];
  labelBgBorderRadius?: number;
  updatable?: boolean | 'source' | 'target';
};

export type GraphEdge<
  Data extends Record<string, unknown> = Record<string, unknown>,
  Type extends string | undefined = string | undefined,
> = Edge<Data, Type> & {
  sourceNode: InternalNode;
  targetNode: InternalNode;
};

export type DefaultEdgeOptions = Partial<Omit<Edge, 'id' | 'source' | 'target'>>;

export type NodeProps<NodeType extends Node = Node> = {
  id: string;
  type: string;
  data: NodeType['data'];
  selected: boolean;
  draggable: boolean;
  selectable: boolean;
  deletable: boolean;
  isConnectable: boolean;
  positionAbsoluteX: number;
  positionAbsoluteY: number;
  zIndex: number;
  dragging: boolean;
  sourcePosition?: Position;
  targetPosition?: Position;
  dragHandle?: string;
  parentId?: string;
  width?: number;
  height?: number;
};

export type EdgeProps<EdgeType extends Edge = Edge> = EdgePosition & {
  id: string;
  source: string;
  target: string;
  sourceHandleId?: string | null;
  targetHandleId?: string | null;
  type?: string;
  data?: EdgeType['data'];
  selected?: boolean;
  animated?: boolean;
  deletable?: boolean;
  selectable?: boolean;
  reconnectable?: boolean | 'source' | 'target';
  label?: string | Component | VNode | null;
  labelStyle?: Styles;
  labelShowBg?: boolean;
  labelBgStyle?: Styles;
  labelBgPadding?: [number, number];
  labelBgBorderRadius?: number;
  style?: Styles;
  markerStart?: string;
  markerEnd?: string;
  interactionWidth?: number;
  curvature?: number;
  pathOptions?: Record<string, unknown>;
};

export type BaseEdgeProps = {
  id?: string;
  path: string;
  label?: string | Component | VNode | null;
  labelX?: number;
  labelY?: number;
  labelStyle?: Styles;
  labelShowBg?: boolean;
  labelBgStyle?: Styles;
  labelBgPadding?: [number, number];
  labelBgBorderRadius?: number;
  markerStart?: string;
  markerEnd?: string;
  interactionWidth?: number;
};

export type BezierEdgeProps = EdgeProps & {
  curvature?: number;
};

export type SimpleBezierEdgeProps = EdgeProps;

export type SmoothStepEdgeProps = EdgeProps & {
  borderRadius?: number;
  offset?: number;
  stepPosition?: number;
};

export type StepEdgeProps = EdgeProps & {
  offset?: number;
};

export type StraightEdgeProps = EdgeProps;

export type EdgeTextProps = {
  x: number;
  y: number;
  label?: string | Component | VNode | null;
  labelStyle?: Styles;
  labelShowBg?: boolean;
  labelBgStyle?: Styles;
  labelBgPadding?: [number, number];
  labelBgBorderRadius?: number;
};

export type HandleConnectableFunc = (node: InternalNode, connectedEdges: Edge[]) => boolean;

export type HandleProps = {
  id?: string | null;
  type?: HandleType;
  position?: Position;
  isConnectable?: boolean | number | 'single' | HandleConnectableFunc;
  isConnectableStart?: boolean;
  isConnectableEnd?: boolean;
  isValidConnection?: VueIsValidConnection;
};

export type ConnectionLineProps<NodeType extends Node = Node> = {
  connectionLineStyle?: Styles;
  connectionLineType: ConnectionLineType;
  connectionStatus: 'valid' | 'invalid' | null;
  fromHandle: HandleBounds;
  fromNode: InternalNode<NodeType>;
  fromPosition: Position;
  fromX: number;
  fromY: number;
  markerEnd?: string;
  markerStart?: string;
  pointer: XYPosition;
  toHandle: HandleBounds | null;
  toNode: InternalNode<NodeType> | null;
  toPosition: Position;
  toX: number;
  toY: number;
};

export type NodeComponent<NodeType extends Node = Node> = Component<NodeProps<NodeType>>;
export type EdgeComponent<EdgeType extends Edge = Edge> = Component<EdgeProps<EdgeType>>;
export type NodeTypes = Record<string, Component>;
export type EdgeTypes = Record<string, Component>;

export type DefaultNodeTypes = {
  input: Component;
  default: Component;
  output: Component;
  group: Component;
};

export type DefaultEdgeTypes = {
  default: Component;
  straight: Component;
  step: Component;
  smoothstep: Component;
  simplebezier: Component;
};

export type NodeMouseEvent<NodeType extends Node = Node> = {
  event: MouseEvent;
  node: NodeType;
};

export type EdgeMouseEvent<EdgeType extends Edge = Edge> = {
  event: MouseEvent;
  edge: EdgeType;
};

export type NodeDragEvent<NodeType extends Node = Node> = {
  event: MouseTouchEvent;
  node: NodeType;
  nodes: NodeType[];
};

export type OnSelectionChangeParams<NodeType extends Node = Node, EdgeType extends Edge = Edge> = {
  nodes: NodeType[];
  edges: EdgeType[];
};

export type OnBeforeDelete<NodeType extends Node = Node, EdgeType extends Edge = Edge> = (params: {
  nodes: NodeType[];
  edges: EdgeType[];
}) => boolean | { nodes: NodeType[]; edges: EdgeType[] } | Promise<boolean | { nodes: NodeType[]; edges: EdgeType[] }>;

export type OnDelete<NodeType extends Node = Node, EdgeType extends Edge = Edge> = (params: {
  nodes: NodeType[];
  edges: EdgeType[];
}) => void;

export type VueFlowSlots = Record<string, Slot | undefined>;

export type EventHookTrigger<T> = {
  on: (fn: (param: T) => void) => { off: () => void };
  off: (fn: (param: T) => void) => void;
  trigger: (param: T) => void;
  clear: () => void;
};

export type VueFlowEmits<NodeType extends Node = Node, EdgeType extends Edge = Edge> = {
  nodesInitialized: EventHookTrigger<InternalNode<NodeType>[]>;
  init: EventHookTrigger<VueFlowInstance<NodeType, EdgeType>>;
  error: EventHookTrigger<VueFlowError>;
  nodesChange: EventHookTrigger<NodeChangeset<any>>;
  edgesChange: EventHookTrigger<EdgeChangeset<any>>;
  connect: EventHookTrigger<Connection>;
  connectStart: EventHookTrigger<{
    event?: MouseTouchEvent;
    nodeId: string | null;
    handleId: string | null;
    handleType: HandleType | null;
  }>;
  connectEnd: EventHookTrigger<{
    event?: MouseTouchEvent;
    connectionState: VueFinalConnectionState<InternalNode<NodeType>>;
  }>;
  clickConnectStart: EventHookTrigger<{
    event?: MouseTouchEvent;
    nodeId: string | null;
    handleId: string | null;
    handleType: HandleType | null;
  }>;
  clickConnectEnd: EventHookTrigger<{
    event?: MouseTouchEvent;
    connectionState: VueFinalConnectionState<InternalNode<NodeType>>;
  }>;
  reconnect: EventHookTrigger<{ oldEdge: EdgeType; newConnection: Connection }>;
  reconnectStart: EventHookTrigger<{ event: MouseTouchEvent; edge: EdgeType; handleType: HandleType }>;
  reconnectEnd: EventHookTrigger<{
    event: MouseTouchEvent;
    edge: EdgeType;
    handleType: HandleType;
    connectionState: VueFinalConnectionState<InternalNode<NodeType>>;
  }>;
  nodeClick: EventHookTrigger<NodeMouseEvent<NodeType>>;
  nodeDoubleClick: EventHookTrigger<NodeMouseEvent<NodeType>>;
  nodeMouseEnter: EventHookTrigger<NodeMouseEvent<NodeType>>;
  nodeMouseMove: EventHookTrigger<NodeMouseEvent<NodeType>>;
  nodeMouseLeave: EventHookTrigger<NodeMouseEvent<NodeType>>;
  nodeContextMenu: EventHookTrigger<NodeMouseEvent<NodeType>>;
  nodeDragStart: EventHookTrigger<NodeDragEvent<NodeType>>;
  nodeDrag: EventHookTrigger<NodeDragEvent<NodeType>>;
  nodeDragStop: EventHookTrigger<NodeDragEvent<NodeType>>;
  selectionDragStart: EventHookTrigger<{ event: MouseTouchEvent; nodes: NodeType[] }>;
  selectionDrag: EventHookTrigger<{ event: MouseTouchEvent; nodes: NodeType[] }>;
  selectionDragStop: EventHookTrigger<{ event: MouseTouchEvent; nodes: NodeType[] }>;
  edgeClick: EventHookTrigger<EdgeMouseEvent<EdgeType>>;
  edgeDoubleClick: EventHookTrigger<EdgeMouseEvent<EdgeType>>;
  edgeMouseEnter: EventHookTrigger<EdgeMouseEvent<EdgeType>>;
  edgeMouseMove: EventHookTrigger<EdgeMouseEvent<EdgeType>>;
  edgeMouseLeave: EventHookTrigger<EdgeMouseEvent<EdgeType>>;
  edgeContextMenu: EventHookTrigger<EdgeMouseEvent<EdgeType>>;
  paneClick: EventHookTrigger<MouseEvent>;
  paneContextMenu: EventHookTrigger<MouseEvent>;
  paneScroll: EventHookTrigger<WheelEvent>;
  paneMouseEnter: EventHookTrigger<MouseEvent>;
  paneMouseMove: EventHookTrigger<MouseEvent>;
  paneMouseLeave: EventHookTrigger<MouseEvent>;
  moveStart: EventHookTrigger<{ event: MouseEvent | TouchEvent | WheelEvent | null; flowTransform: Viewport }>;
  move: EventHookTrigger<{ event: MouseEvent | TouchEvent | WheelEvent | null; flowTransform: Viewport }>;
  moveEnd: EventHookTrigger<{ event: MouseEvent | TouchEvent | WheelEvent | null; flowTransform: Viewport }>;
  viewportChange: EventHookTrigger<Viewport>;
  selectionStart: EventHookTrigger<MouseEvent>;
  selectionEnd: EventHookTrigger<MouseEvent>;
  selectionContextMenu: EventHookTrigger<{ event: MouseEvent; nodes: NodeType[] }>;
  selectionChange: EventHookTrigger<OnSelectionChangeParams<NodeType, EdgeType>>;
  nodesDelete: EventHookTrigger<NodeType[]>;
  edgesDelete: EventHookTrigger<EdgeType[]>;
  delete: EventHookTrigger<{ nodes: NodeType[]; edges: EdgeType[] }>;
  miniMapNodeClick: EventHookTrigger<{ event: MouseEvent; node: NodeType; connectedEdges: EdgeType[] }>;
  miniMapNodeDoubleClick: EventHookTrigger<{ event: MouseEvent; node: NodeType; connectedEdges: EdgeType[] }>;
  miniMapNodeMouseEnter: EventHookTrigger<{ event: MouseEvent; node: NodeType; connectedEdges: EdgeType[] }>;
  miniMapNodeMouseMove: EventHookTrigger<{ event: MouseEvent; node: NodeType; connectedEdges: EdgeType[] }>;
  miniMapNodeMouseLeave: EventHookTrigger<{ event: MouseEvent; node: NodeType; connectedEdges: EdgeType[] }>;
};

export type VueFlowProps<NodeType extends Node = Node, EdgeType extends Edge = Edge> = {
  id?: string;
  nodes?: NodeType[];
  edges?: EdgeType[];
  defaultNodes?: NodeType[];
  defaultEdges?: EdgeType[];
  nodeTypes?: NodeTypes;
  edgeTypes?: EdgeTypes;
  defaultEdgeOptions?: DefaultEdgeOptions;
  defaultMarkerColor?: string;
  defaultViewport?: Viewport;
  viewport?: Viewport;
  minZoom?: number;
  maxZoom?: number;
  translateExtent?: CoordinateExtent;
  nodeExtent?: CoordinateExtent;
  nodeOrigin?: NodeOrigin;
  snapToGrid?: boolean;
  snapGrid?: SnapGrid;
  nodesDraggable?: boolean;
  nodesConnectable?: boolean;
  nodesFocusable?: boolean;
  edgesFocusable?: boolean;
  edgesReconnectable?: boolean;
  elementsSelectable?: boolean;
  selectNodesOnDrag?: boolean;
  elevateNodesOnSelect?: boolean;
  elevateEdgesOnSelect?: boolean;
  zIndexMode?: ZIndexMode;
  onlyRenderVisibleElements?: boolean;
  autoPanOnConnect?: boolean;
  autoPanOnNodeDrag?: boolean;
  autoPanSpeed?: number;
  nodeDragThreshold?: number;
  paneDragThreshold?: number;
  paneClickDistance?: number;
  connectionRadius?: number;
  connectionDragThreshold?: number;
  connectionMode?: ConnectionMode;
  connectionLineType?: ConnectionLineType;
  connectionLineStyle?: Styles;
  connectionLineComponent?: Component;
  connectOnClick?: boolean;
  reconnectRadius?: number;
  panOnDrag?: boolean | number[];
  panOnScroll?: boolean;
  panOnScrollMode?: PanOnScrollMode;
  panOnScrollSpeed?: number;
  preventScrolling?: boolean;
  zoomOnScroll?: boolean;
  zoomOnPinch?: boolean;
  zoomOnDoubleClick?: boolean;
  selectionOnDrag?: boolean;
  selectionMode?: SelectionMode;
  selectionKeyCode?: KeyCode | boolean | null;
  multiSelectionKeyCode?: KeyCode | boolean | null;
  deleteKeyCode?: KeyCode | boolean | null;
  zoomActivationKeyCode?: KeyCode | boolean | null;
  panActivationKeyCode?: KeyCode | boolean | null;
  disableKeyboardA11y?: boolean;
  noDragClassName?: string;
  noWheelClassName?: string;
  noPanClassName?: string;
  ariaLabelConfig?: Partial<AriaLabelConfig>;
  colorMode?: ColorMode;
  fitViewOnInit?: boolean;
  fitView?: boolean;
  fitViewOptions?: FitViewOptions<NodeType>;
  isValidConnection?: VueIsValidConnection<EdgeType>;
  onBeforeDelete?: OnBeforeDelete<NodeType, EdgeType>;
  debug?: boolean;
  proOptions?: { hideAttribution?: boolean };
  autoConnect?: boolean;
  applyDefault?: boolean;
};

export type VueFlowState<NodeType extends Node = Node, EdgeType extends Edge = Edge> = {
  id: string;
  engine: WasmFlowEngine;
  vueFlowRef: HTMLDivElement | null;
  paneRef: HTMLDivElement | null;
  viewportRef: HTMLDivElement | null;
  panZoom: WasmPanZoom | null;
  nodes: NodeType[];
  edges: EdgeType[];
  internalNodes: InternalNode<NodeType>[];
  nodeLookup: NodeLookup<NodeType>;
  edgeLookup: EdgeLookup<EdgeType>;
  connectionLookup: ConnectionLookup;
  visibleNodeIds: string[];
  visibleEdgeIds: string[];
  edgeGeometries: Map<string, ComputedEdgeGeometry>;
  nodesInitialized: boolean;
  version: number;
  edgesVersion: number;
  nodeTypes: NodeTypes;
  edgeTypes: EdgeTypes;
  defaultEdgeOptions?: DefaultEdgeOptions;
  defaultMarkerColor?: string;
  viewport: Viewport;
  transform: Transform;
  dimensions: Dimensions;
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
  connectionLineStyle?: Styles;
  connectionLineComponent?: Component;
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
  selectionKeyCode: KeyCode | boolean | null;
  multiSelectionKeyCode: KeyCode | boolean | null;
  deleteKeyCode: KeyCode | boolean | null;
  zoomActivationKeyCode: KeyCode | boolean | null;
  panActivationKeyCode: KeyCode | boolean | null;
  panActivationKeyPressed: boolean;
  zoomActivationKeyPressed: boolean;
  disableKeyboardA11y: boolean;
  noDragClassName: string;
  noWheelClassName: string;
  noPanClassName: string;
  ariaLabelConfig: AriaLabelConfig;
  ariaLiveMessage: string;
  colorMode: ColorMode;
  fitViewOnInit: boolean;
  fitViewOptions?: FitViewOptions<NodeType>;
  fitViewDone: boolean;
  paneDragging: boolean;
  userSelectionRect: SelectionRect | null;
  userSelectionActive: boolean;
  multiSelectionActive: boolean;
  nodesSelectionActive: boolean;
  connection: VueConnectionState<InternalNode<NodeType>>;
  connectionClickStartHandle: HandleBounds | null;
  isValidConnection?: VueIsValidConnection<EdgeType>;
  onBeforeDelete?: OnBeforeDelete<NodeType, EdgeType>;
  debug: boolean;
  hideAttribution: boolean;
  autoConnect: boolean;
  applyDefault: boolean;
  hasControlledNodes: boolean;
  hasControlledEdges: boolean;
  initialized: boolean;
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

export type VueFlowInstance<NodeType extends Node = Node, EdgeType extends Edge = Edge> = {
  id: string;
  engine: WasmFlowEngine;
  viewport: ComputedRef<Viewport>;
  nodes: ComputedRef<NodeType[]>;
  edges: ComputedRef<EdgeType[]>;
  getNodes: ComputedRef<NodeType[]>;
  getEdges: ComputedRef<EdgeType[]>;
  getSelectedNodes: ComputedRef<NodeType[]>;
  getSelectedEdges: ComputedRef<EdgeType[]>;
  areNodesInitialized: ComputedRef<boolean>;
  emits: VueFlowEmits<NodeType, EdgeType>;
  setNodes: (nodes: NodeType[] | ((nodes: NodeType[]) => NodeType[])) => void;
  setEdges: (edges: EdgeType[] | ((edges: EdgeType[]) => EdgeType[])) => void;
  addNodes: (nodes: NodeType | NodeType[]) => void;
  addEdges: (edges: EdgeType | Connection | (EdgeType | Connection)[]) => void;
  removeNodes: (nodes: (NodeType | string)[], removeConnectedEdges?: boolean, removeChildren?: boolean) => Promise<void>;
  removeEdges: (edges: (EdgeType | string)[]) => Promise<void>;
  updateNode: (
    id: string,
    nodeUpdate: Partial<NodeType> | ((node: NodeType) => Partial<NodeType>),
    options?: { replace?: boolean },
  ) => void;
  updateNodeData: (
    id: string,
    dataUpdate: Partial<NodeType['data']> | ((node: NodeType) => Partial<NodeType['data']>),
    options?: { replace?: boolean },
  ) => void;
  updateEdge: (oldEdge: EdgeType, newConnection: Connection, options?: { shouldReplaceId?: boolean }) => void;
  updateEdgeData: (
    id: string,
    dataUpdate: Partial<NonNullable<EdgeType['data']>> | ((edge: EdgeType) => Partial<NonNullable<EdgeType['data']>>),
    options?: { replace?: boolean },
  ) => void;
  reconnectEdge: (oldEdge: EdgeType, newConnection: Connection, options?: { shouldReplaceId?: boolean }) => void;
  applyNodeChanges: (changes: NodeChange<any>[] | NodeChangeset<any>) => void;
  applyEdgeChanges: (changes: EdgeChange<any>[] | EdgeChangeset<any>) => void;
  emitNodeChanges: (changes: NodeChange<any>[]) => void;
  emitEdgeChanges: (changes: EdgeChange<any>[]) => void;
  updateNodeInternals: UpdateNodeInternals;
  updateNodeMeasurements: (items: MeasurementBatchItem[]) => void;
  deleteElements: (params: {
    nodes?: (NodeType | { id: string })[];
    edges?: (EdgeType | { id: string })[];
  }) => Promise<{ deletedNodes: NodeType[]; deletedEdges: EdgeType[] }>;
  getNode: (id: string | undefined) => NodeType | undefined;
  getInternalNode: (id: string | undefined) => InternalNode<NodeType> | undefined;
  findNode: (id: string | undefined) => InternalNode<NodeType> | undefined;
  getEdge: (id: string | undefined) => EdgeType | undefined;
  findEdge: (id: string | undefined) => EdgeType | undefined;
  getIncomers: (node: NodeType | string) => NodeType[];
  getOutgoers: (node: NodeType | string) => NodeType[];
  getConnectedEdges: (nodeOrNodes: (NodeType | { id: string }) | (NodeType | { id: string })[] | string) => EdgeType[];
  getIntersectingNodes: (
    nodeOrRect: NodeType | Rect,
    partially?: boolean,
    nodes?: NodeType[],
  ) => NodeType[];
  isNodeIntersecting: (node: NodeType | Rect, area: Rect, partially?: boolean) => boolean;
  getNodesBounds: (nodes?: (NodeType | InternalNode<NodeType> | string)[]) => Rect;
  getNodeConnections: (params: { nodeId: string; type?: HandleType; handleId?: string | null }) => NodeConnection[];
  getHandleConnections: (params: { type: HandleType; nodeId: string; id?: string | null }) => NodeConnection[];
  addSelectedNodes: (nodes: (NodeType | string)[]) => void;
  addSelectedEdges: (edges: (EdgeType | string)[]) => void;
  removeSelectedNodes: (nodes?: (NodeType | string)[]) => void;
  removeSelectedEdges: (edges?: (EdgeType | string)[]) => void;
  removeSelectedElements: (params?: { nodes?: NodeType[]; edges?: EdgeType[] }) => void;
  setInteractive: (isInteractive: boolean) => void;
  setViewport: SetViewport;
  syncViewport: (viewport: Viewport) => void;
  getViewport: GetViewport;
  panBy: (delta: XYPosition) => boolean;
  zoomIn: ZoomInOut;
  zoomOut: ZoomInOut;
  zoomTo: ZoomTo;
  setCenter: SetCenter;
  fitView: (options?: FitViewOptions<NodeType>) => Promise<boolean>;
  fitBounds: (bounds: Rect, options?: FitBoundsOptions) => Promise<boolean>;
  screenToFlowCoordinate: (position: XYPosition, snapToGrid?: boolean) => XYPosition;
  flowToScreenCoordinate: (position: XYPosition) => XYPosition;
  project: (position: XYPosition) => XYPosition;
  updateConnection: (state: VueConnectionState<InternalNode<NodeType>>) => void;
  cancelConnection: () => void;
  moveSelectedNodes: (dx: number, dy: number) => void;
  refreshVisibility: () => void;
  refreshEdgeGeometries: () => void;
  syncEngineOptions: () => void;
  setState: (patch: Partial<VueFlowProps<NodeType, EdgeType>>) => void;
  setPaneClickDistance: (distance: number) => void;
  setMinZoom: (zoom: number) => void;
  setMaxZoom: (zoom: number) => void;
  setTranslateExtent: (extent: CoordinateExtent) => void;
  setNodeExtent: (extent: CoordinateExtent) => void;
  toObject: () => {
    nodes: NodeType[];
    edges: EdgeType[];
    position: [number, number];
    zoom: number;
    viewport: Viewport;
  };
  fromObject: (obj: {
    nodes?: NodeType[];
    edges?: EdgeType[];
    position?: [number, number];
    zoom?: number;
    viewport?: Viewport;
  }) => Promise<void>;
  onConnect: VueFlowEmits<NodeType, EdgeType>['connect']['on'];
  onConnectStart: VueFlowEmits<NodeType, EdgeType>['connectStart']['on'];
  onConnectEnd: VueFlowEmits<NodeType, EdgeType>['connectEnd']['on'];
  onClickConnectStart: VueFlowEmits<NodeType, EdgeType>['clickConnectStart']['on'];
  onClickConnectEnd: VueFlowEmits<NodeType, EdgeType>['clickConnectEnd']['on'];
  onReconnect: VueFlowEmits<NodeType, EdgeType>['reconnect']['on'];
  onReconnectStart: VueFlowEmits<NodeType, EdgeType>['reconnectStart']['on'];
  onReconnectEnd: VueFlowEmits<NodeType, EdgeType>['reconnectEnd']['on'];
  onNodesChange: VueFlowEmits<NodeType, EdgeType>['nodesChange']['on'];
  onEdgesChange: VueFlowEmits<NodeType, EdgeType>['edgesChange']['on'];
  onNodeClick: VueFlowEmits<NodeType, EdgeType>['nodeClick']['on'];
  onNodeDoubleClick: VueFlowEmits<NodeType, EdgeType>['nodeDoubleClick']['on'];
  onNodeMouseEnter: VueFlowEmits<NodeType, EdgeType>['nodeMouseEnter']['on'];
  onNodeMouseMove: VueFlowEmits<NodeType, EdgeType>['nodeMouseMove']['on'];
  onNodeMouseLeave: VueFlowEmits<NodeType, EdgeType>['nodeMouseLeave']['on'];
  onNodeContextMenu: VueFlowEmits<NodeType, EdgeType>['nodeContextMenu']['on'];
  onNodeDragStart: VueFlowEmits<NodeType, EdgeType>['nodeDragStart']['on'];
  onNodeDrag: VueFlowEmits<NodeType, EdgeType>['nodeDrag']['on'];
  onNodeDragStop: VueFlowEmits<NodeType, EdgeType>['nodeDragStop']['on'];
  onEdgeClick: VueFlowEmits<NodeType, EdgeType>['edgeClick']['on'];
  onEdgeDoubleClick: VueFlowEmits<NodeType, EdgeType>['edgeDoubleClick']['on'];
  onEdgeMouseEnter: VueFlowEmits<NodeType, EdgeType>['edgeMouseEnter']['on'];
  onEdgeMouseMove: VueFlowEmits<NodeType, EdgeType>['edgeMouseMove']['on'];
  onEdgeMouseLeave: VueFlowEmits<NodeType, EdgeType>['edgeMouseLeave']['on'];
  onEdgeContextMenu: VueFlowEmits<NodeType, EdgeType>['edgeContextMenu']['on'];
  onPaneClick: VueFlowEmits<NodeType, EdgeType>['paneClick']['on'];
  onPaneContextMenu: VueFlowEmits<NodeType, EdgeType>['paneContextMenu']['on'];
  onPaneScroll: VueFlowEmits<NodeType, EdgeType>['paneScroll']['on'];
  onPaneMouseEnter: VueFlowEmits<NodeType, EdgeType>['paneMouseEnter']['on'];
  onPaneMouseMove: VueFlowEmits<NodeType, EdgeType>['paneMouseMove']['on'];
  onPaneMouseLeave: VueFlowEmits<NodeType, EdgeType>['paneMouseLeave']['on'];
  onMoveStart: VueFlowEmits<NodeType, EdgeType>['moveStart']['on'];
  onMove: VueFlowEmits<NodeType, EdgeType>['move']['on'];
  onMoveEnd: VueFlowEmits<NodeType, EdgeType>['moveEnd']['on'];
  onViewportChange: VueFlowEmits<NodeType, EdgeType>['viewportChange']['on'];
  onSelectionStart: VueFlowEmits<NodeType, EdgeType>['selectionStart']['on'];
  onSelectionEnd: VueFlowEmits<NodeType, EdgeType>['selectionEnd']['on'];
  onSelectionContextMenu: VueFlowEmits<NodeType, EdgeType>['selectionContextMenu']['on'];
  onSelectionChange: VueFlowEmits<NodeType, EdgeType>['selectionChange']['on'];
  onNodesDelete: VueFlowEmits<NodeType, EdgeType>['nodesDelete']['on'];
  onEdgesDelete: VueFlowEmits<NodeType, EdgeType>['edgesDelete']['on'];
  onDelete: VueFlowEmits<NodeType, EdgeType>['delete']['on'];
  onNodesInitialized: VueFlowEmits<NodeType, EdgeType>['nodesInitialized']['on'];
  onInit: VueFlowEmits<NodeType, EdgeType>['init']['on'];
  onError: VueFlowEmits<NodeType, EdgeType>['error']['on'];
  destroy: () => void;
};

export type {
  Box,
  ComputedEdgeGeometry,
  Dimensions,
  EdgeMarkerType,
  EdgePosition,
  NodeDragItem,
  PanelPosition,
  Rect,
  SelectionRect,
  Viewport,
  XYPosition,
};
