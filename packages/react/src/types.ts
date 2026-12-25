import type { CSSProperties, ComponentType, MouseEvent as ReactMouseEvent, ReactNode } from 'react';
import type {
  AriaLabelConfig,
  ColorMode,
  Connection,
  ConnectionLineType,
  ConnectionMode,
  CoordinateExtent,
  EdgeBase,
  EdgeChange,
  EdgeMarkerType,
  EngineMetrics,
  FitBoundsOptions,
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
  SnapGrid,
  Viewport,
  ViewportHelperFunctionOptions,
  XYPosition,
  ZIndexMode,
} from '@wasmflow/system';

export type Node<
  NodeData extends Record<string, unknown> = Record<string, unknown>,
  NodeType extends string | undefined = string | undefined,
> = NodeBase<NodeData, NodeType> & {
  style?: CSSProperties;
  className?: string;
};

export type InternalNode<NodeType extends Node = Node> = InternalNodeBase<NodeType>;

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

export type NodeTypes = Record<string, ComponentType<NodeProps<any>>>;
export type EdgeTypes = Record<string, ComponentType<EdgeProps<any>>>;

export type ConnectionLineComponentProps = {
  connectionLineStyle?: CSSProperties;
  connectionLineType: ConnectionLineType;
  fromNode: InternalNode;
  fromHandle: HandleBounds;
  fromX: number;
  fromY: number;
  toX: number;
  toY: number;
  fromPosition: Position;
  toPosition: Position;
  connectionStatus: 'valid' | 'invalid' | null;
  toNode: InternalNode | null;
  toHandle: HandleBounds | null;
};

export type ConnectionLineComponent = ComponentType<ConnectionLineComponentProps>;

export type DefaultEdgeOptions = Omit<
  Edge,
  'id' | 'source' | 'target' | 'sourceHandle' | 'targetHandle' | 'selected'
>;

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
export type OnSelectionChangeFunc<NodeType extends Node = Node, EdgeType extends Edge = Edge> = (params: {
  nodes: NodeType[];
  edges: EdgeType[];
}) => void;
export type FitViewOptions<NodeType extends Node = Node> = {
  padding?: Padding;
  includeHiddenNodes?: boolean;
  minZoom?: number;
  maxZoom?: number;
  duration?: number;
  interpolate?: 'smooth' | 'linear';
  nodes?: (NodeType | { id: string })[];
};

export type NodeMouseHandler<NodeType extends Node = Node> = (event: ReactMouseEvent, node: NodeType) => void;
export type EdgeMouseHandler<EdgeType extends Edge = Edge> = (event: ReactMouseEvent, edge: EdgeType) => void;

export type ReactFlowJsonObject<NodeType extends Node = Node, EdgeType extends Edge = Edge> = {
  nodes: NodeType[];
  edges: EdgeType[];
  viewport: Viewport;
};

export type WasmFlowInstance<NodeType extends Node = Node, EdgeType extends Edge = Edge> = {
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
  getEngineMetrics: () => EngineMetrics;
  viewportInitialized: boolean;
};

export type WasmFlowProps<NodeType extends Node = Node, EdgeType extends Edge = Edge> = {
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
  onSelectionChange?: OnSelectionChangeFunc<NodeType, EdgeType>;
  onEdgeClick?: EdgeMouseHandler<EdgeType>;
  onEdgeDoubleClick?: EdgeMouseHandler<EdgeType>;
  onEdgeMouseEnter?: EdgeMouseHandler<EdgeType>;
  onEdgeMouseLeave?: EdgeMouseHandler<EdgeType>;
  onEdgeContextMenu?: EdgeMouseHandler<EdgeType>;
  onPaneClick?: (event: ReactMouseEvent) => void;
  onPaneContextMenu?: (event: ReactMouseEvent | MouseEvent) => void;
  onMoveStart?: OnMoveStart;
  onMove?: OnMove;
  onMoveEnd?: OnMoveEnd;
  onViewportChange?: OnViewportChange;
  onInit?: (instance: WasmFlowInstance<NodeType, EdgeType>) => void;
  onError?: (id: string, message: string) => void;
  isValidConnection?: IsValidConnection<EdgeType>;
  connectionMode?: ConnectionMode;
  connectionLineType?: ConnectionLineType;
  connectionLineStyle?: CSSProperties;
  connectionLineComponent?: ConnectionLineComponent;
  connectionRadius?: number;
  connectionDragThreshold?: number;
  connectOnClick?: boolean;
  edgesReconnectable?: boolean;
  reconnectRadius?: number;
  defaultMarkerColor?: string;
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
  autoPanSpeed?: number;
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
  ariaLabelConfig?: Partial<AriaLabelConfig>;
  proOptions?: { hideAttribution?: boolean };
  attributionPosition?: PanelPosition;
  id?: string;
  className?: string;
  style?: CSSProperties;
  children?: ReactNode;
};

export type ReactFlowProps<NodeType extends Node = Node, EdgeType extends Edge = Edge> = WasmFlowProps<
  NodeType,
  EdgeType
>;
export type ReactFlowInstance<NodeType extends Node = Node, EdgeType extends Edge = Edge> = WasmFlowInstance<
  NodeType,
  EdgeType
>;

export type { SelectionRect, EdgeMarkerType };
