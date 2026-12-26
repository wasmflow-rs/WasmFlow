import type {
  AriaLabelConfig,
  BezierPathOptions,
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
  EdgeChange as SystemEdgeChange,
  EdgeChangeset,
  EdgeMarker,
  EdgeMarkerType,
  EdgePosition,
  FinalConnectionState,
  FitBoundsOptions as SystemFitBoundsOptions,
  HandleBounds,
  HandleType,
  InternalNodeBase,
  IsValidConnection,
  KeyCode,
  NodeBase,
  NodeChange as SystemNodeChange,
  NodeChangeset,
  NodeConnection,
  NodeDragItem,
  NodeOrigin,
  OnConnect,
  OnConnectEnd,
  OnConnectStart,
  OnConnectStartParams,
  OnMove,
  OnMoveEnd,
  OnMoveStart,
  OnReconnect,
  Padding,
  PanOnScrollMode,
  PanelPosition,
  PanZoomInstance,
  Position,
  Rect,
  SelectionMode,
  SelectionRect,
  SetCenterOptions,
  SmoothStepPathOptions,
  SnapGrid,
  Transform,
  Viewport,
  ViewportHelperFunctionOptions,
  WasmFlowEngine,
  WasmPanZoom,
  XYPosition,
  ZIndexMode,
  AddChange,
  DimensionChange,
  PositionChange,
  RemoveChange,
  SelectionChange,
} from '@wasmflow-rs/system';
import type { Component, ComputedRef, CSSProperties, Slot, VNode } from 'vue';
import type { VueFlowError } from '../utils/errors';

export type { SetCenterOptions };

export type Styles = CSSProperties;
export type ClassFunc<ElementType> = (element: ElementType) => string | undefined | void;
export type StyleFunc<ElementType> = (element: ElementType) => Styles | undefined | void;
export type MouseTouchEvent = MouseEvent | TouchEvent | PointerEvent;

export type NodeBaseCompat<NodeType extends Node = Node> = NodeBase<NodeType['data'], string | undefined>;
export type EdgeBaseCompat<EdgeType extends Edge = Edge> = EdgeBase<NonNullable<EdgeType['data']>, string | undefined>;

export type VueNodeChange<NodeType extends Node = Node> = SystemNodeChange<any> & { id: string };
export type VueEdgeChange<EdgeType extends Edge = Edge> = SystemEdgeChange<any> & { id: string };
export type NodeChange<NodeType extends Node = Node> =
  | DimensionChange
  | PositionChange
  | SelectionChange
  | RemoveChange
  | AddChange<NodeType>;
export type EdgeChange<EdgeType extends Edge = Edge> =
  | SelectionChange
  | RemoveChange
  | AddChange<EdgeType>;
export type ElementChange = NodeChange | EdgeChange;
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
> = Omit<EdgeBase<Data, Type>, 'style' | 'className' | 'label' | 'ariaLabel'> & {
  class?: string | Record<string, boolean> | (string | Record<string, boolean>)[];
  className?: string;
  style?: Styles | StyleFunc<any>;
  label?: string | Component | VNode | null;
  ariaLabel?: string | null;
  labelStyle?: Styles;
  labelShowBg?: boolean;
  labelBgStyle?: Styles;
  labelBgPadding?: [number, number];
  labelBgBorderRadius?: number;
  updatable?: boolean | 'source' | 'target';
  focusable?: boolean;
  domAttributes?: Record<string, unknown>;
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
  hasListeners?: () => boolean;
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

export type BuiltInNode =
  | Node<{ label: string }, 'input' | 'output' | 'default'>
  | Node<Record<string, never>, 'group'>;

export interface EdgeLabelOptions {
  labelStyle?: CSSProperties;
  labelShowBg?: boolean;
  labelBgStyle?: CSSProperties;
  labelBgPadding?: [number, number];
  labelBgBorderRadius?: number;
}

export type EdgeReconnectable = boolean | 'target' | 'source';

export interface DefaultEdge<
  Data extends Record<string, unknown> = Record<string, unknown>,
  Type extends string = string,
> extends Omit<EdgeBase<Data, Type>, 'label'>,
    EdgeLabelOptions {
  label?: string | VNode | Component<EdgeTextProps>;
  markerStart?: EdgeMarkerType;
  markerEnd?: EdgeMarkerType;
}

export type BezierEdgeType<Data extends Record<string, unknown> = Record<string, unknown>> =
  DefaultEdge<Data> & {
    type: 'default';
    pathOptions?: BezierPathOptions;
  };

export type SmoothStepEdgeType<Data extends Record<string, unknown> = Record<string, unknown>> =
  DefaultEdge<Data> & {
    type: 'smoothstep';
    pathOptions?: SmoothStepPathOptions;
  };

export type CSSVars =
  | '--xy-edge-stroke'
  | '--xy-edge-stroke-width'
  | '--xy-edge-stroke-selected'
  | '--xy-connectionline-stroke'
  | '--xy-connectionline-stroke-width'
  | '--xy-attribution-background-color'
  | '--xy-minimap-background-color'
  | '--xy-minimap-mask-background-color'
  | '--xy-minimap-mask-stroke-color'
  | '--xy-minimap-mask-stroke-width'
  | '--xy-minimap-node-background-color'
  | '--xy-minimap-node-stroke-color'
  | '--xy-minimap-node-stroke-width'
  | '--xy-background-color'
  | '--xy-background-pattern-color'
  | '--xy-resize-background-color'
  | '--xy-node-color'
  | '--xy-node-border'
  | '--xy-node-border-selected'
  | '--xy-node-background-color'
  | '--xy-node-boxshadow-hover'
  | '--xy-node-boxshadow-selected'
  | '--xy-node-border-radius'
  | '--xy-handle-background-color'
  | '--xy-handle-border-color'
  | '--xy-selection-background-color'
  | '--xy-selection-border'
  | '--xy-controls-button-background-color'
  | '--xy-controls-button-background-color-hover'
  | '--xy-controls-button-color'
  | '--xy-controls-button-color-hover'
  | '--xy-controls-button-border-color'
  | '--xy-controls-box-shadow'
  | '--xy-edge-label-background-color'
  | '--xy-edge-label-color';

export interface CustomThemeVars {
  [key: string]: string | number | undefined;
}

export type ThemeVars = { [key in CSSVars]?: CSSProperties['color'] };
export type ClassValue = string | Record<string, boolean> | ClassValue[];

export interface FlowExportObject {
  nodes: Node[];
  edges: Edge[];
  viewport: Viewport;
}

type NodeByType<NodeType extends Node, T extends string> = NodeType extends any
  ? T extends NonNullable<NodeType['type']>
    ? NodeType
    : never
  : never;

type EdgeByType<EdgeType extends Edge, T extends string> = EdgeType extends any
  ? T extends NonNullable<EdgeType['type']>
    ? EdgeType
    : never
  : never;

export type NodeSlots<NodeType extends Node = Node> = Partial<
  {
    [T in NonNullable<NodeType['type']> as `node-${T}`]: (nodeProps: NodeProps<NodeByType<NodeType, T>>) => any;
  } & Record<`node-${string}`, (nodeProps: NodeProps<NodeType>) => any>
>;

export type EdgeSlots<EdgeType extends Edge = Edge> = Partial<
  {
    [T in NonNullable<EdgeType['type']> as `edge-${T}`]: (edgeProps: EdgeProps<EdgeByType<EdgeType, T>>) => any;
  } & Record<`edge-${string}`, (edgeProps: EdgeProps<EdgeType>) => any>
>;

export type ConnectionStatus = 'valid' | 'invalid';
export type HandleConnectable = boolean | number | 'single' | HandleConnectableFunc;

export interface PanelProps {
  position?: PanelPosition;
  label?: string | null;
}

export interface ProOptions {
  account?: string;
  hideAttribution: boolean;
}

export type NodeTypesObject<NodeType extends Node = Node> = {
  [key in keyof DefaultNodeTypes]?: NodeComponent<BuiltInNode>;
} & Record<string, NodeComponent<NodeType>>;

export type EdgeTypesObject<EdgeType extends Edge = Edge> = {
  [key in keyof DefaultEdgeTypes]?: EdgeComponent;
} & Record<string, EdgeComponent<EdgeType>>;

export interface ConnectEndEvent<NodeType extends Node = Node> {
  event: MouseTouchEvent;
  connectionState: VueFinalConnectionState<InternalNode<NodeType>>;
}

export interface EdgeReconnectEvent<EdgeType extends Edge = Edge> {
  event: MouseTouchEvent;
  edge: EdgeType;
  connection: Connection;
}

export interface EdgeReconnectStartEvent<EdgeType extends Edge = Edge> {
  event: MouseTouchEvent;
  edge: EdgeType;
  handleType: HandleType;
}

export interface EdgeReconnectEndEvent<NodeType extends Node = Node, EdgeType extends Edge = Edge> {
  event: MouseTouchEvent;
  edge: EdgeType;
  handleType: HandleType;
  connectionState: VueFinalConnectionState<InternalNode<NodeType>>;
}

export interface SelectionChangeEvent<NodeType extends Node = Node, EdgeType extends Edge = Edge> {
  nodes: NodeType[];
  edges: EdgeType[];
}

export type EventHookOn<T> = (fn: (param: T) => void) => { off: () => void };
export type EventHookExtended<T> = EventHookTrigger<T> & {
  on: EventHookOn<T>;
};

export interface FlowEvents<NodeType extends Node = Node, EdgeType extends Edge = Edge> {
  nodesChange: NodeChangeset<any>;
  edgesChange: EdgeChangeset<any>;
  nodeDoubleClick: NodeMouseEvent<NodeType>;
  nodeClick: NodeMouseEvent<NodeType>;
  nodeMouseEnter: NodeMouseEvent<NodeType>;
  nodeMouseMove: NodeMouseEvent<NodeType>;
  nodeMouseLeave: NodeMouseEvent<NodeType>;
  nodeContextMenu: NodeMouseEvent<NodeType>;
  nodeDragStart: NodeDragEvent<NodeType>;
  nodeDrag: NodeDragEvent<NodeType>;
  nodeDragStop: NodeDragEvent<NodeType>;
  nodesInitialized: NodeType[];
  updateNodeInternals: string[];
  miniMapNodeClick: NodeMouseEvent<NodeType>;
  miniMapNodeDoubleClick: NodeMouseEvent<NodeType>;
  miniMapNodeMouseEnter: NodeMouseEvent<NodeType>;
  miniMapNodeMouseMove: NodeMouseEvent<NodeType>;
  miniMapNodeMouseLeave: NodeMouseEvent<NodeType>;
  connect: Connection;
  connectStart: { event?: MouseEvent | TouchEvent } & OnConnectStartParams;
  connectEnd: ConnectEndEvent<NodeType>;
  clickConnectStart: { event?: MouseEvent | TouchEvent } & OnConnectStartParams;
  clickConnectEnd: ConnectEndEvent<NodeType>;
  init: VueFlowInstance<NodeType, EdgeType>;
  move: { event: MouseTouchEvent | null; viewport: Viewport };
  moveStart: { event: MouseTouchEvent | null; viewport: Viewport };
  moveEnd: { event: MouseTouchEvent | null; viewport: Viewport };
  selectionDragStart: NodeDragEvent<NodeType>;
  selectionDrag: NodeDragEvent<NodeType>;
  selectionDragStop: NodeDragEvent<NodeType>;
  selectionContextMenu: { event: MouseEvent; nodes: NodeType[] };
  selectionStart: MouseEvent;
  selectionEnd: MouseEvent;
  selectionChange: SelectionChangeEvent<NodeType, EdgeType>;
  viewportChangeStart: Viewport;
  viewportChange: Viewport;
  viewportChangeEnd: Viewport;
  paneScroll: WheelEvent | undefined;
  paneClick: MouseEvent;
  paneContextMenu: MouseEvent;
  paneMouseEnter: PointerEvent;
  paneMouseMove: PointerEvent;
  paneMouseLeave: PointerEvent;
  edgeContextMenu: EdgeMouseEvent<EdgeType>;
  edgeMouseEnter: EdgeMouseEvent<EdgeType>;
  edgeMouseMove: EdgeMouseEvent<EdgeType>;
  edgeMouseLeave: EdgeMouseEvent<EdgeType>;
  edgeDoubleClick: EdgeMouseEvent<EdgeType>;
  edgeClick: EdgeMouseEvent<EdgeType>;
  reconnectStart: EdgeReconnectStartEvent<EdgeType>;
  reconnect: EdgeReconnectEvent<EdgeType>;
  reconnectEnd: EdgeReconnectEndEvent<NodeType, EdgeType>;
  nodesDelete: NodeType[];
  edgesDelete: EdgeType[];
  delete: { nodes: NodeType[]; edges: EdgeType[] };
  error: VueFlowError;
}

export type FlowHooks<NodeType extends Node = Node, EdgeType extends Edge = Edge> = Readonly<{
  [key in keyof FlowEvents<NodeType, EdgeType>]: EventHookExtended<FlowEvents<NodeType, EdgeType>[key]>;
}>;

export type FlowHooksOn<NodeType extends Node = Node, EdgeType extends Edge = Edge> = Readonly<{
  [key in keyof FlowEvents<NodeType, EdgeType> as `on${Capitalize<key>}`]: EventHookOn<
    FlowEvents<NodeType, EdgeType>[key]
  >;
}>;

export type FlowHooksEmit<NodeType extends Node = Node, EdgeType extends Edge = Edge> = Readonly<{
  [key in keyof FlowEvents<NodeType, EdgeType>]: EventHookTrigger<FlowEvents<NodeType, EdgeType>[key]>;
}>;

export type FitBoundsOptions = SystemFitBoundsOptions;
export type FitView<NodeType extends Node = Node> = (
  fitViewOptions?: FitViewOptions<NodeType>,
) => Promise<boolean>;
export type FitBounds = (bounds: Rect, options?: FitBoundsOptions) => Promise<boolean>;

export interface ViewportFunctions<NodeType extends Node = Node> {
  zoomIn: ZoomInOut;
  zoomOut: ZoomInOut;
  zoomTo: ZoomTo;
  setViewport: SetViewport;
  getViewport: GetViewport;
  fitView: FitView<NodeType>;
  setCenter: SetCenter;
  fitBounds: FitBounds;
}

export interface UpdateNodeDimensionsParams {
  id: string;
  nodeElement: HTMLDivElement;
  forceUpdate?: boolean;
}

export interface FitViewRequest<NodeType extends Node = Node> {
  options?: FitViewOptions<NodeType>;
  resolver: {
    promise: Promise<boolean>;
    resolve: (value: boolean) => void;
    reject: (reason?: unknown) => void;
  };
}

export type SetNodes<NodeType extends Node = Node> = (
  nodes: NodeType[] | ((nodes: NodeType[]) => NodeType[]),
) => void;
export type SetEdges<EdgeType extends Edge = Edge> = (
  edges: EdgeType[] | ((edges: EdgeType[]) => EdgeType[]),
) => void;
export type AddNodes<NodeType extends Node = Node> = (
  nodes: NodeType | NodeType[] | ((nodes: NodeType[]) => NodeType | NodeType[]),
) => void;
export type AddEdges<EdgeType extends Edge = Edge> = (
  edgesOrConnections:
    | (EdgeType | Connection)
    | (EdgeType | Connection)[]
    | ((edges: EdgeType[]) => (EdgeType | Connection) | (EdgeType | Connection)[]),
) => void;
export type RemoveNodes<NodeType extends Node = Node> = (
  nodes:
    | (string | NodeType)
    | (NodeType | string)[]
    | ((nodes: NodeType[]) => (string | NodeType) | (NodeType | string)[]),
  removeConnectedEdges?: boolean,
  removeChildren?: boolean,
) => void;
export type RemoveEdges<EdgeType extends Edge = Edge> = (
  edges:
    | (string | EdgeType)
    | (EdgeType | string)[]
    | ((edges: EdgeType[]) => (string | EdgeType) | (EdgeType | string)[]),
) => void;
export type DeleteElements<NodeType extends Node = Node, EdgeType extends Edge = Edge> = (elements: {
  nodes?: (Partial<NodeType> & { id: string })[];
  edges?: (Partial<EdgeType> & { id: string })[];
}) => Promise<{ deletedNodes: NodeType[]; deletedEdges: EdgeType[] }>;
export type ReconnectEdge<EdgeType extends Edge = Edge> = (
  oldEdge: EdgeType,
  newConnection: Connection,
  shouldReplaceId?: boolean,
) => EdgeType | false;
export type UpdateEdge<EdgeType extends Edge = Edge> = (
  id: string,
  edgeUpdate: Partial<EdgeType> | ((edge: EdgeType) => Partial<EdgeType>),
  options?: { replace: boolean },
) => void;
export type UpdateEdgeData<EdgeType extends Edge = Edge> = (
  id: string,
  dataUpdate: Partial<EdgeType['data']> | ((edge: EdgeType) => Partial<EdgeType['data']>),
  options?: { replace: boolean },
) => void;
export type UpdateNode<NodeType extends Node = Node> = (
  id: string,
  nodeUpdate: Partial<NodeType> | ((node: InternalNode<NodeType>) => Partial<NodeType>),
  options?: { replace: boolean },
) => void;
export type UpdateNodeData<NodeType extends Node = Node> = (
  id: string,
  dataUpdate: Partial<NodeType['data']> | ((node: InternalNode<NodeType>) => Partial<NodeType['data']>),
  options?: { replace: boolean },
) => void;
export type UpdateNodePosition = (dragItems: NodeDragItem[], changed: boolean, dragging: boolean) => void;
export type UpdateNodeDimensions = (updates: UpdateNodeDimensionsParams[]) => void;
export type GetNode<NodeType extends Node = Node> = (id: string | undefined | null) => NodeType | undefined;
export type GetInternalNode<NodeType extends Node = Node> = (
  id: string | undefined | null,
) => InternalNode<NodeType> | undefined;
export type GetEdge<EdgeType extends Edge = Edge> = (id: string | undefined | null) => EdgeType | undefined;
export type GetIntersectingNodes<NodeType extends Node = Node> = (
  node: (Partial<NodeType> & { id: NodeType['id'] }) | Rect,
  partially?: boolean,
  nodes?: InternalNode<NodeType>[],
) => InternalNode<NodeType>[];
export type IsNodeIntersecting<NodeType extends Node = Node> = (
  node: (Partial<NodeType> & { id: NodeType['id'] }) | Rect,
  area: Rect,
  partially?: boolean,
) => boolean;

export type State<NodeType extends Node = Node, EdgeType extends Edge = Edge> = VueFlowState<
  NodeType,
  EdgeType
>;

export type SetStateOptions<NodeType extends Node = Node, EdgeType extends Edge = Edge> = Partial<
  Omit<State<NodeType, EdgeType>, 'nodes' | 'edges' | 'vueFlowRef' | 'viewportRef' | 'dimensions'>
> &
  Partial<Pick<VueFlowProps<NodeType, EdgeType>, 'fitView'>>;

export type SetState<NodeType extends Node = Node, EdgeType extends Edge = Edge> = (
  state:
    | SetStateOptions<NodeType, EdgeType>
    | ((state: State<NodeType, EdgeType>) => SetStateOptions<NodeType, EdgeType>),
) => void;

export interface Actions<NodeType extends Node = Node, EdgeType extends Edge = Edge>
  extends ViewportFunctions<NodeType> {
  setNodes: SetNodes<NodeType>;
  setEdges: SetEdges<EdgeType>;
  addNodes: AddNodes<NodeType>;
  addEdges: AddEdges<EdgeType>;
  removeNodes: RemoveNodes<NodeType>;
  removeEdges: RemoveEdges<EdgeType>;
  deleteElements: DeleteElements<NodeType, EdgeType>;
  getNode: GetNode<NodeType>;
  getInternalNode: GetInternalNode<NodeType>;
  getEdge: GetEdge<EdgeType>;
  reconnectEdge: ReconnectEdge<EdgeType>;
  updateEdge: UpdateEdge<EdgeType>;
  updateEdgeData: UpdateEdgeData<EdgeType>;
  updateNode: UpdateNode<NodeType>;
  updateNodeData: UpdateNodeData<NodeType>;
  addSelectedEdges: (edges: EdgeType[]) => void;
  addSelectedNodes: (nodes: NodeType[]) => void;
  removeSelectedEdges: (edges?: EdgeType[]) => void;
  removeSelectedNodes: (nodes?: NodeType[]) => void;
  resetSelectedElements: () => void;
  setMinZoom: (zoom: number) => void;
  setMaxZoom: (zoom: number) => void;
  setTranslateExtent: (translateExtent: CoordinateExtent) => void;
  setNodeExtent: (nodeExtent: CoordinateExtent) => void;
  setInteractive: (isInteractive: boolean) => void;
  setState: SetState<NodeType, EdgeType>;
  toObject: () => FlowExportObject;
  updateNodeInternals: UpdateNodeInternals;
  updateConnection: (connection: VueConnectionState<InternalNode<NodeType>>) => void;
  cancelConnection: () => void;
  updateNodePositions: UpdateNodePosition;
  updateNodeDimensions: UpdateNodeDimensions;
  getNodesBounds: (nodes: (NodeType | InternalNode<NodeType> | string)[]) => Rect;
  getIntersectingNodes: GetIntersectingNodes<NodeType>;
  isNodeIntersecting: IsNodeIntersecting<NodeType>;
  getConnectedEdges: (nodes: Node[]) => EdgeType[];
  getNodeConnections: (params: {
    type?: HandleType;
    nodeId: string;
    handleId?: string | null;
  }) => NodeConnection[];
  panBy: (delta: XYPosition) => Promise<boolean>;
  viewportInitialized: ComputedRef<boolean>;
}

export interface Getters<NodeType extends Node = Node, EdgeType extends Edge = Edge> {
  getNodes: readonly NodeType[];
  getEdges: readonly EdgeType[];
  getSelectedNodes: readonly NodeType[];
  getSelectedEdges: readonly EdgeType[];
  viewport: Viewport;
}

export type ComputedGetters<NodeType extends Node = Node, EdgeType extends Edge = Edge> = {
  [key in keyof Getters<NodeType, EdgeType>]: ComputedRef<Getters<NodeType, EdgeType>[key]>;
};

export interface VueFlowStoreHandle<NodeType extends Node = Node, EdgeType extends Edge = Edge> {
  instance: VueFlowInstance<NodeType, EdgeType>;
  state: VueFlowState<NodeType, EdgeType>;
}

export type { EdgeMarker, PanZoomInstance };
