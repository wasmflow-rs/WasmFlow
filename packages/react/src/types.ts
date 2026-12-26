import type {
  ComponentType,
  CSSProperties,
  HTMLAttributes,
  MouseEvent as ReactMouseEvent,
  ReactNode,
  SVGAttributes,
  WheelEvent as ReactWheelEvent,
} from 'react';
import type {
  AriaLabelConfig,
  BezierPathOptions,
  ColorMode,
  Connection,
  ConnectionLineType,
  ConnectionMode,
  CoordinateExtent,
  EdgeBase,
  EdgeChange,
  EdgeMarkerType,
  EdgePosition,
  EngineMetrics,
  FinalConnectionState,
  FitBoundsOptions,
  FitViewParamsBase,
  HandleBounds,
  HandleType,
  InternalNodeBase,
  IsValidConnection,
  KeyCode,
  NodeBase,
  NodeChange,
  NodeConnection,
  NodeOrigin,
  OnConnect,
  OnConnectEnd,
  OnConnectStart,
  OnError,
  OnMove,
  OnMoveEnd,
  OnMoveStart,
  OnReconnect,
  OnSelectionDrag,
  OnViewportChange,
  Padding,
  PanOnScrollMode,
  PanelPosition,
  Position,
  Rect,
  SelectionMode,
  SelectionRect,
  SetCenterOptions,
  SmoothStepPathOptions,
  SnapGrid,
  StepPathOptions,
  Viewport,
  ViewportHelperFunctionOptions,
  XYPosition,
  ZIndexMode,
} from '@wasmflow-rs/system';

export type Node<
  NodeData extends Record<string, unknown> = Record<string, unknown>,
  NodeType extends string | undefined = string | undefined,
> = NodeBase<NodeData, NodeType> & {
  style?: CSSProperties;
  className?: string;
  focusable?: boolean;
  ariaRole?: string;
  domAttributes?: Omit<HTMLAttributes<HTMLDivElement>, 'id' | 'style' | 'className' | 'draggable' | 'role'>;
};

export type InternalNode<NodeType extends Node = Node> = InternalNodeBase<NodeType> & {
  internals: InternalNodeBase<NodeType>['internals'] & {
    userNode?: NodeType;
  };
};

export type Edge<
  EdgeData extends Record<string, unknown> = Record<string, unknown>,
  EdgeType extends string | undefined = string | undefined,
> = EdgeBase<EdgeData, EdgeType> & {
  label?: ReactNode;
  labelStyle?: CSSProperties;
  labelShowBg?: boolean;
  labelBgStyle?: CSSProperties;
  labelBgPadding?: [number, number];
  labelBgBorderRadius?: number;
  style?: CSSProperties;
  className?: string;
  focusable?: boolean;
  ariaRole?: string;
  domAttributes?: Omit<SVGAttributes<SVGGElement>, 'id' | 'style' | 'className' | 'role'>;
};

export type NodeProps<NodeType extends Node = Node> = {
  id: string;
  data: NodeType['data'];
  type: string;
  selected: boolean;
  isConnectable: boolean;
  dragging: boolean;
  draggable: boolean;
  selectable: boolean;
  deletable: boolean;
  zIndex: number;
  positionAbsoluteX: number;
  positionAbsoluteY: number;
  sourcePosition?: Position;
  targetPosition?: Position;
  width?: number;
  height?: number;
  dragHandle?: string;
  parentId?: string;
};

export type EdgeTextProps = Omit<SVGAttributes<SVGGElement>, 'x' | 'y' | 'children'> & {
  x: number;
  y: number;
  label?: ReactNode;
  labelStyle?: CSSProperties;
  labelShowBg?: boolean;
  labelBgStyle?: CSSProperties;
  labelBgPadding?: [number, number];
  labelBgBorderRadius?: number;
  children?: ReactNode;
};

export type BaseEdgeProps = {
  id?: string;
  path: string;
  labelX?: number;
  labelY?: number;
  label?: ReactNode;
  labelStyle?: CSSProperties;
  labelShowBg?: boolean;
  labelBgStyle?: CSSProperties;
  labelBgPadding?: [number, number];
  labelBgBorderRadius?: number;
  style?: CSSProperties;
  markerEnd?: string;
  markerStart?: string;
  interactionWidth?: number;
};

export type EdgeProps<EdgeType extends Edge = Edge> = {
  id: string;
  source: string;
  target: string;
  sourceX: number;
  sourceY: number;
  targetX: number;
  targetY: number;
  sourcePosition: Position;
  targetPosition: Position;
  sourceHandleId?: string | null;
  targetHandleId?: string | null;
  data?: EdgeType['data'];
  type?: string;
  selected?: boolean;
  animated?: boolean;
  selectable?: boolean;
  deletable?: boolean;
  label?: ReactNode;
  labelStyle?: CSSProperties;
  labelShowBg?: boolean;
  labelBgStyle?: CSSProperties;
  labelBgPadding?: [number, number];
  labelBgBorderRadius?: number;
  style?: CSSProperties;
  markerStart?: string;
  markerEnd?: string;
  interactionWidth?: number;
  pathOptions?: Record<string, unknown>;
};

export type BezierEdgeProps<EdgeType extends Edge = Edge> = EdgeProps<EdgeType>;
export type SimpleBezierEdgeProps<EdgeType extends Edge = Edge> = EdgeProps<EdgeType>;
export type SmoothStepEdgeProps<EdgeType extends Edge = Edge> = EdgeProps<EdgeType>;
export type StepEdgeProps<EdgeType extends Edge = Edge> = EdgeProps<EdgeType>;
export type StraightEdgeProps<EdgeType extends Edge = Edge> = EdgeProps<EdgeType>;

export type NodeTypes = Record<string, ComponentType<NodeProps<any>>>;
export type EdgeTypes = Record<string, ComponentType<EdgeProps<any>>>;

export type ConnectionLineComponentProps<NodeType extends Node = Node> = {
  connectionLineStyle?: CSSProperties;
  connectionLineType: ConnectionLineType;
  fromNode: InternalNode<NodeType>;
  fromHandle: HandleBounds;
  fromX: number;
  fromY: number;
  toX: number;
  toY: number;
  fromPosition: Position;
  toPosition: Position;
  connectionStatus: 'valid' | 'invalid' | null;
  toNode: InternalNode<NodeType> | null;
  toHandle: HandleBounds | null;
  pointer?: XYPosition | null;
};

export type ConnectionLineComponent<NodeType extends Node = Node> = ComponentType<
  ConnectionLineComponentProps<NodeType>
>;

export type DefaultEdgeOptions = Omit<
  Edge,
  'id' | 'source' | 'target' | 'sourceHandle' | 'targetHandle' | 'selected'
>;

export type ProOptions = {
  account?: string;
  hideAttribution?: boolean;
};

export type OnNodesChange<NodeType extends Node = Node> = (changes: NodeChange<NodeType>[]) => void;
export type OnEdgesChange<EdgeType extends Edge = Edge> = (changes: EdgeChange<EdgeType>[]) => void;
export type OnNodesDelete<NodeType extends Node = Node> = (nodes: NodeType[]) => void;
export type OnEdgesDelete<EdgeType extends Edge = Edge> = (edges: EdgeType[]) => void;
export type OnDelete<NodeType extends Node = Node, EdgeType extends Edge = Edge> = (params: {
  nodes: NodeType[];
  edges: EdgeType[];
}) => void;
export type OnBeforeDelete<NodeType extends Node = Node, EdgeType extends Edge = Edge> = (params: {
  nodes: NodeType[];
  edges: EdgeType[];
}) => Promise<boolean | { nodes: NodeType[]; edges: EdgeType[] }> | boolean | { nodes: NodeType[]; edges: EdgeType[] };
export type OnNodeDrag<NodeType extends Node = Node> = (
  event: MouseEvent | TouchEvent | PointerEvent,
  node: NodeType,
  nodes: NodeType[],
) => void;
export type SelectionDragHandler<NodeType extends Node = Node> = OnSelectionDrag<NodeType>;
export type OnSelectionChangeFunc<NodeType extends Node = Node, EdgeType extends Edge = Edge> = (params: {
  nodes: NodeType[];
  edges: EdgeType[];
}) => void;
export type OnInit<NodeType extends Node = Node, EdgeType extends Edge = Edge> = (
  instance: WasmFlowInstance<NodeType, EdgeType>,
) => void;

export type FitViewOptions<NodeType extends Node = Node> = {
  padding?: Padding;
  includeHiddenNodes?: boolean;
  minZoom?: number;
  maxZoom?: number;
  duration?: number;
  interpolate?: 'smooth' | 'linear';
  /** Optional custom easing function; forwarded once `@wasmflow-rs/system` exposes `ease`. */
  ease?: (t: number) => number;
  nodes?: (NodeType | { id: string })[];
};

export type NodeMouseHandler<NodeType extends Node = Node> = (event: ReactMouseEvent, node: NodeType) => void;
export type EdgeMouseHandler<EdgeType extends Edge = Edge> = (event: ReactMouseEvent, edge: EdgeType) => void;

export type ReactFlowJsonObject<NodeType extends Node = Node, EdgeType extends Edge = Edge> = {
  nodes: NodeType[];
  edges: EdgeType[];
  viewport: Viewport;
};

export type UpdateNodeInternals = (nodeId: string | string[]) => void;

export type InternalNodeUpdate = {
  id: string;
  nodeElement: HTMLElement;
  force?: boolean;
};

export type UseNodeConnectionsParams = {
  id?: string;
  handleType?: HandleType;
  handleId?: string | null;
  onConnect?: (connections: NodeConnection[]) => void;
  onDisconnect?: (connections: NodeConnection[]) => void;
};

export type UseHandleConnectionsParams = {
  type: HandleType;
  id?: string | null;
  nodeId?: string;
  onConnect?: (connections: NodeConnection[]) => void;
  onDisconnect?: (connections: NodeConnection[]) => void;
};

export type GeneralHelpers<NodeType extends Node = Node, EdgeType extends Edge = Edge> = {
  getNodes: () => NodeType[];
  setNodes: (payload: NodeType[] | ((nodes: NodeType[]) => NodeType[])) => void;
  addNodes: (payload: NodeType[] | NodeType) => void;
  getNode: (id: string) => NodeType | undefined;
  getInternalNode: (id: string) => InternalNode<NodeType> | undefined;
  getEdges: () => EdgeType[];
  setEdges: (payload: EdgeType[] | ((edges: EdgeType[]) => EdgeType[])) => void;
  addEdges: (payload: EdgeType[] | EdgeType) => void;
  getEdge: (id: string) => EdgeType | undefined;
  toObject: () => ReactFlowJsonObject<NodeType, EdgeType>;
  deleteElements: (params: {
    nodes?: (NodeType | { id: string })[];
    edges?: (EdgeType | { id: string })[];
  }) => Promise<{ deletedNodes: NodeType[]; deletedEdges: EdgeType[] }>;
  getIntersectingNodes: (
    node: NodeType | { id: string } | Rect,
    partially?: boolean,
    nodes?: NodeType[],
  ) => NodeType[];
  isNodeIntersecting: (node: NodeType | { id: string } | Rect, area: Rect, partially?: boolean) => boolean;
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
  changeParent: (nodeId: string, parentId: string | null) => void;
  updateEdge: (
    id: string,
    edgeUpdate: Partial<EdgeType> | ((edge: EdgeType) => Partial<EdgeType>),
    options?: { replace?: boolean },
  ) => void;
  updateEdgeData: (
    id: string,
    dataUpdate: Partial<EdgeType['data']> | ((edge: EdgeType) => Partial<EdgeType['data']>),
    options?: { replace?: boolean },
  ) => void;
  getNodesBounds: (nodes: (NodeType | InternalNode<NodeType> | string)[]) => Rect;
  getNodeConnections: (params: {
    nodeId: string;
    type?: HandleType;
    handleId?: string | null;
  }) => NodeConnection[];
  fitView: (options?: FitViewOptions<NodeType>) => Promise<boolean>;
};

export type ViewportHelperFunctions = {
  fitBounds: (bounds: Rect, options?: FitBoundsOptions) => Promise<boolean>;
  setCenter: (x: number, y: number, options?: SetCenterOptions) => Promise<boolean>;
  setViewport: (viewport: Viewport, options?: ViewportHelperFunctionOptions) => Promise<boolean>;
  getViewport: () => Viewport;
  zoomIn: (options?: ViewportHelperFunctionOptions) => Promise<boolean>;
  zoomOut: (options?: ViewportHelperFunctionOptions) => Promise<boolean>;
  zoomTo: (zoomLevel: number, options?: ViewportHelperFunctionOptions) => Promise<boolean>;
  getZoom: () => number;
  screenToFlowPosition: (pos: XYPosition, options?: { snapToGrid?: boolean }) => XYPosition;
  flowToScreenPosition: (pos: XYPosition) => XYPosition;
  viewportInitialized: boolean;
};

export type WasmFlowInstance<NodeType extends Node = Node, EdgeType extends Edge = Edge> = GeneralHelpers<
  NodeType,
  EdgeType
> &
  ViewportHelperFunctions & {
    getEngineMetrics: () => EngineMetrics;
  };

export interface WasmFlowProps<NodeType extends Node = Node, EdgeType extends Edge = Edge>
  extends Omit<HTMLAttributes<HTMLDivElement>, 'onError'> {
  nodes?: NodeType[];
  edges?: EdgeType[];
  defaultNodes?: NodeType[];
  defaultEdges?: EdgeType[];
  nodeTypes?: NodeTypes;
  edgeTypes?: EdgeTypes;
  defaultEdgeOptions?: DefaultEdgeOptions;
  onNodesChange?: OnNodesChange<NodeType>;
  onEdgesChange?: OnEdgesChange<EdgeType>;
  onConnect?: OnConnect;
  onConnectStart?: OnConnectStart;
  onConnectEnd?: OnConnectEnd<NodeType>;
  onClickConnectStart?: OnConnectStart;
  onClickConnectEnd?: OnConnectEnd<NodeType>;
  onReconnect?: OnReconnect<EdgeType>;
  onReconnectStart?: (
    event: MouseEvent | TouchEvent | PointerEvent | ReactMouseEvent,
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
  onSelectionDragStart?: SelectionDragHandler<NodeType>;
  onSelectionDrag?: SelectionDragHandler<NodeType>;
  onSelectionDragStop?: SelectionDragHandler<NodeType>;
  onSelectionStart?: (event: ReactMouseEvent) => void;
  onSelectionEnd?: (event: ReactMouseEvent) => void;
  onSelectionContextMenu?: (event: ReactMouseEvent, nodes: NodeType[]) => void;
  onSelectionChange?: OnSelectionChangeFunc<NodeType, EdgeType>;
  onEdgeClick?: EdgeMouseHandler<EdgeType>;
  onEdgeDoubleClick?: EdgeMouseHandler<EdgeType>;
  onEdgeMouseEnter?: EdgeMouseHandler<EdgeType>;
  onEdgeMouseMove?: EdgeMouseHandler<EdgeType>;
  onEdgeMouseLeave?: EdgeMouseHandler<EdgeType>;
  onEdgeContextMenu?: EdgeMouseHandler<EdgeType>;
  onPaneScroll?: (event?: ReactWheelEvent) => void;
  onPaneClick?: (event: ReactMouseEvent) => void;
  onPaneContextMenu?: (event: ReactMouseEvent | MouseEvent) => void;
  onPaneMouseEnter?: (event: ReactMouseEvent) => void;
  onPaneMouseMove?: (event: ReactMouseEvent) => void;
  onPaneMouseLeave?: (event: ReactMouseEvent) => void;
  onMoveStart?: OnMoveStart;
  onMove?: OnMove;
  onMoveEnd?: OnMoveEnd;
  onViewportChange?: OnViewportChange;
  onInit?: OnInit<NodeType, EdgeType>;
  onError?: OnError;
  isValidConnection?: IsValidConnection<EdgeType>;
  connectionMode?: ConnectionMode;
  connectionLineType?: ConnectionLineType;
  connectionLineStyle?: CSSProperties;
  connectionLineComponent?: ConnectionLineComponent<NodeType>;
  connectionLineContainerStyle?: CSSProperties;
  connectionLineWrapperStyles?: CSSProperties;
  connectionRadius?: number;
  connectionDragThreshold?: number;
  connectOnClick?: boolean;
  edgesReconnectable?: boolean;
  reconnectRadius?: number;
  defaultMarkerColor?: string | null;
  defaultViewport?: Viewport;
  viewport?: Viewport;
  fitView?: boolean;
  fitViewOptions?: FitViewOptions<NodeType>;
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
  elementsSelectable?: boolean;
  selectNodesOnDrag?: boolean;
  elevateNodesOnSelect?: boolean;
  elevateEdgesOnSelect?: boolean;
  zIndexMode?: ZIndexMode;
  onlyRenderVisibleElements?: boolean;
  autoPanOnConnect?: boolean;
  autoPanOnNodeDrag?: boolean;
  autoPanOnSelection?: boolean;
  autoPanOnNodeFocus?: boolean;
  autoPanSpeed?: number;
  clickDistance?: number;
  nodeDragThreshold?: number;
  paneDragThreshold?: number;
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
  selectionKeyCode?: KeyCode | null;
  multiSelectionKeyCode?: KeyCode | null;
  deleteKeyCode?: KeyCode | null;
  panActivationKeyCode?: KeyCode | null;
  zoomActivationKeyCode?: KeyCode | null;
  disableKeyboardA11y?: boolean;
  noDragClassName?: string;
  noWheelClassName?: string;
  noPanClassName?: string;
  colorMode?: ColorMode;
  forceColorMode?: ColorMode;
  width?: number;
  height?: number;
  debug?: boolean;
  ariaLabelConfig?: Partial<AriaLabelConfig>;
  proOptions?: ProOptions;
  attributionPosition?: PanelPosition;
  id?: string;
  className?: string;
  style?: CSSProperties;
  children?: ReactNode;
}

export type ReactFlowProps<NodeType extends Node = Node, EdgeType extends Edge = Edge> = WasmFlowProps<
  NodeType,
  EdgeType
>;
export type ReactFlowInstance<NodeType extends Node = Node, EdgeType extends Edge = Edge> = WasmFlowInstance<
  NodeType,
  EdgeType
>;

export type BuiltInNode =
  | Node<{ label: string }, 'input' | 'output' | 'default' | undefined>
  | Node<Record<string, never>, 'group'>;

export type BuiltInEdge =
  | (Edge<Record<string, unknown>, 'smoothstep'> & { pathOptions?: SmoothStepPathOptions })
  | (Edge<Record<string, unknown>, 'default'> & { pathOptions?: BezierPathOptions })
  | (Edge<Record<string, unknown>, 'step'> & { pathOptions?: StepPathOptions })
  | Edge<Record<string, unknown>, 'straight'>;

export type { IsValidConnection };

export type OnSelectionChangeParams<NodeType extends Node = Node, EdgeType extends Edge = Edge> = {
  nodes: NodeType[];
  edges: EdgeType[];
};

export type UnselectNodesAndEdgesParams<NodeType extends Node = Node, EdgeType extends Edge = Edge> = {
  nodes?: NodeType[];
  edges?: EdgeType[];
};

export type DeleteElementsOptions<NodeType extends Node = Node, EdgeType extends Edge = Edge> = {
  nodes?: (NodeType | { id: NodeType['id'] })[];
  edges?: (EdgeType | { id: EdgeType['id'] })[];
};

export type FitView<NodeType extends Node = Node> = (
  fitViewOptions?: FitViewOptions<NodeType>,
) => Promise<boolean>;

export type FitViewParams<NodeType extends Node = Node> = FitViewParamsBase<NodeType>;

export type EdgeLabelOptions = {
  label?: ReactNode;
  labelStyle?: CSSProperties;
  labelShowBg?: boolean;
  labelBgStyle?: CSSProperties;
  labelBgPadding?: [number, number];
  labelBgBorderRadius?: number;
};

export type EdgeComponentProps = EdgePosition &
  EdgeLabelOptions & {
    id?: EdgeProps['id'];
    markerStart?: EdgeProps['markerStart'];
    markerEnd?: EdgeProps['markerEnd'];
    interactionWidth?: EdgeProps['interactionWidth'];
    style?: EdgeProps['style'];
    sourceHandleId?: EdgeProps['sourceHandleId'];
    targetHandleId?: EdgeProps['targetHandleId'];
  };

export type EdgeComponentWithPathOptions<PathOptions> = EdgeComponentProps & {
  pathOptions?: PathOptions;
};

export type NodeWrapperProps<NodeType extends Node = Node> = {
  id: string;
  nodesConnectable: boolean;
  elementsSelectable: boolean;
  nodesDraggable: boolean;
  nodesFocusable: boolean;
  onClick?: NodeMouseHandler<NodeType>;
  onDoubleClick?: NodeMouseHandler<NodeType>;
  onMouseEnter?: NodeMouseHandler<NodeType>;
  onMouseMove?: NodeMouseHandler<NodeType>;
  onMouseLeave?: NodeMouseHandler<NodeType>;
  onContextMenu?: NodeMouseHandler<NodeType>;
  resizeObserver: ResizeObserver | null;
  noDragClassName: string;
  noPanClassName: string;
  rfId: string;
  disableKeyboardA11y: boolean;
  nodeTypes?: NodeTypes;
  nodeExtent?: CoordinateExtent;
  onError?: OnError;
};

export type EdgeWrapperProps<EdgeType extends Edge = Edge> = {
  id: string;
  edgesFocusable: boolean;
  edgesReconnectable: boolean;
  elementsSelectable: boolean;
  noPanClassName: string;
  onClick?: EdgeMouseHandler<EdgeType>;
  onDoubleClick?: EdgeMouseHandler<EdgeType>;
  onReconnect?: OnReconnect<EdgeType>;
  onContextMenu?: EdgeMouseHandler<EdgeType>;
  onMouseEnter?: EdgeMouseHandler<EdgeType>;
  onMouseMove?: EdgeMouseHandler<EdgeType>;
  onMouseLeave?: EdgeMouseHandler<EdgeType>;
  reconnectRadius?: number;
  onReconnectStart?: (event: ReactMouseEvent, edge: EdgeType, handleType: HandleType) => void;
  onReconnectEnd?: (
    event: MouseEvent | TouchEvent | PointerEvent,
    edge: EdgeType,
    handleType: HandleType,
    connectionState: FinalConnectionState,
  ) => void;
  rfId?: string;
  edgeTypes?: EdgeTypes;
  onError?: OnError;
};

export type { SelectionRect, EdgeMarkerType };
