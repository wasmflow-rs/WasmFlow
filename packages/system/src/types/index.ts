export enum Position {
  Left = 'left',
  Top = 'top',
  Right = 'right',
  Bottom = 'bottom',
}

export const oppositePosition: Record<Position, Position> = {
  [Position.Left]: Position.Right,
  [Position.Right]: Position.Left,
  [Position.Top]: Position.Bottom,
  [Position.Bottom]: Position.Top,
};

export type Align = 'center' | 'start' | 'end';
export type EdgeToolbarAlignX = 'left' | 'center' | 'right';
export type EdgeToolbarAlignY = 'top' | 'center' | 'bottom';

export type PanelPosition =
  | 'top-left'
  | 'top-center'
  | 'top-right'
  | 'bottom-left'
  | 'bottom-center'
  | 'bottom-right'
  | 'center-left'
  | 'center-right';

export type XYPosition = { x: number; y: number };
export type XYZPosition = XYPosition & { z: number };
export type Dimensions = { width: number; height: number };
export type Rect = Dimensions & XYPosition;
export type Box = XYPosition & { x2: number; y2: number };
export type Transform = [number, number, number];
export type CoordinateExtent = [[number, number], [number, number]];
export type SnapGrid = [number, number];
export type NodeOrigin = [number, number];

export type PaddingUnit = 'px' | '%';
export type PaddingWithUnit = `${number}${PaddingUnit}` | number;
export type Padding =
  | PaddingWithUnit
  | {
      top?: PaddingWithUnit;
      right?: PaddingWithUnit;
      bottom?: PaddingWithUnit;
      left?: PaddingWithUnit;
      x?: PaddingWithUnit;
      y?: PaddingWithUnit;
    };

export type Viewport = {
  x: number;
  y: number;
  zoom: number;
};

export type KeyCode = string | Array<string>;
export type ColorMode = 'light' | 'dark' | 'system';
export type ZIndexMode = 'auto' | 'basic' | 'manual';

export enum PanOnScrollMode {
  Free = 'free',
  Vertical = 'vertical',
  Horizontal = 'horizontal',
}

export enum SelectionMode {
  Partial = 'partial',
  Full = 'full',
}

export type SelectionRect = Rect & {
  startX: number;
  startY: number;
};

export enum ConnectionMode {
  Strict = 'strict',
  Loose = 'loose',
}

export enum ConnectionLineType {
  Bezier = 'default',
  Straight = 'straight',
  Step = 'step',
  SmoothStep = 'smoothstep',
  SimpleBezier = 'simplebezier',
}

export enum MarkerType {
  Arrow = 'arrow',
  ArrowClosed = 'arrowclosed',
}

export type EdgeMarker = {
  type: MarkerType | `${MarkerType}`;
  color?: string | null;
  width?: number;
  height?: number;
  markerUnits?: string;
  orient?: string;
  strokeWidth?: number;
};

export type EdgeMarkerType = string | EdgeMarker;

export type MarkerProps = EdgeMarker & {
  id: string;
};

export type HandleType = 'source' | 'target';

export type HandleBounds = {
  id?: string | null;
  nodeId: string;
  x: number;
  y: number;
  position: Position;
  type: HandleType;
  width: number;
  height: number;
};

export type NodeHandleBounds = {
  source: HandleBounds[] | null;
  target: HandleBounds[] | null;
};

export type NodeHandle = Omit<HandleBounds, 'nodeId' | 'width' | 'height'> & {
  width?: number;
  height?: number;
};

export type NodeBase<
  NodeData extends Record<string, unknown> = Record<string, unknown>,
  NodeType extends string | undefined = string | undefined,
> = {
  id: string;
  position: XYPosition;
  data: NodeData;
  sourcePosition?: Position;
  targetPosition?: Position;
  hidden?: boolean;
  selected?: boolean;
  dragging?: boolean;
  draggable?: boolean;
  selectable?: boolean;
  connectable?: boolean;
  deletable?: boolean;
  dragHandle?: string;
  width?: number;
  height?: number;
  initialWidth?: number;
  initialHeight?: number;
  parentId?: string;
  zIndex?: number;
  extent?: 'parent' | CoordinateExtent | null;
  expandParent?: boolean;
  ariaLabel?: string;
  origin?: NodeOrigin;
  handles?: NodeHandle[];
  measured?: {
    width?: number;
    height?: number;
  };
  resizing?: boolean;
  style?: Record<string, unknown>;
  className?: string;
} & (undefined extends NodeType ? { type?: string } : { type: NodeType });

export type InternalNodeBase<NodeType extends NodeBase = NodeBase> = Omit<NodeType, 'measured'> & {
  measured: {
    width?: number;
    height?: number;
  };
  internals: {
    positionAbsolute: XYPosition;
    z: number;
    rootParentIndex?: number;
    handleBounds?: NodeHandleBounds;
    isParent: boolean;
  };
};

export type EdgeBase<
  EdgeData extends Record<string, unknown> = Record<string, unknown>,
  EdgeType extends string | undefined = string | undefined,
> = {
  id: string;
  type?: EdgeType;
  source: string;
  target: string;
  sourceHandle?: string | null;
  targetHandle?: string | null;
  animated?: boolean;
  hidden?: boolean;
  deletable?: boolean;
  selectable?: boolean;
  reconnectable?: boolean | 'source' | 'target';
  data?: EdgeData;
  selected?: boolean;
  markerStart?: EdgeMarkerType;
  markerEnd?: EdgeMarkerType;
  zIndex?: number;
  ariaLabel?: string;
  interactionWidth?: number;
  label?: unknown;
  style?: Record<string, unknown>;
  className?: string;
  pathOptions?: Record<string, unknown>;
};

export type EdgePosition = {
  sourceX: number;
  sourceY: number;
  targetX: number;
  targetY: number;
  sourcePosition: Position;
  targetPosition: Position;
};

export type EdgePathResult = {
  path: string;
  labelX: number;
  labelY: number;
  offsetX: number;
  offsetY: number;
};

export type ComputedEdgeGeometry = {
  id: string;
  position: EdgePosition;
  path: EdgePathResult;
  zIndex: number;
};

export type BezierPathOptions = { curvature?: number };
export type SmoothStepPathOptions = {
  offset?: number;
  borderRadius?: number;
  stepPosition?: number;
};
export type StepPathOptions = { offset?: number };

export type Connection = {
  source: string;
  target: string;
  sourceHandle: string | null;
  targetHandle: string | null;
};

export type NodeConnection = Connection & { edgeId: string };

export type ConnectionInProgress<NodeType extends InternalNodeBase = InternalNodeBase> = {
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
};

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

export const initialConnection: NoConnection = {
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

export type ConnectionState<NodeType extends InternalNodeBase = InternalNodeBase> =
  | ConnectionInProgress<NodeType>
  | NoConnection;

export type FinalConnectionState<NodeType extends InternalNodeBase = InternalNodeBase> = Omit<
  ConnectionState<NodeType>,
  'inProgress' | 'toPosition'
> & {
  toPosition: Position | null;
};

export type NodeDragItem = {
  id: string;
  position: XYPosition;
  distance: XYPosition;
  measured: Dimensions;
  positionAbsolute: XYPosition;
  extent?: 'parent' | CoordinateExtent | null;
  parentId?: string;
  origin?: NodeOrigin;
  expandParent?: boolean;
  dragging?: boolean;
};

export type OnError = (id: string, message: string) => void;
export type IsValidConnection<EdgeType extends EdgeBase = EdgeBase> = (
  edge: EdgeType | Connection,
) => boolean;
export type OnConnectStartParams = {
  nodeId: string | null;
  handleId: string | null;
  handleType: HandleType | null;
};
export type OnConnectStart = (event: MouseEvent | TouchEvent | PointerEvent, params: OnConnectStartParams) => void;
export type OnConnect = (connection: Connection) => void;
export type OnConnectEnd<NodeType extends NodeBase = NodeBase> = (
  event: MouseEvent | TouchEvent | PointerEvent,
  connectionState: FinalConnectionState<InternalNodeBase<NodeType>>,
) => void;
export type OnMove = (event: MouseEvent | TouchEvent | WheelEvent | null, viewport: Viewport) => void;
export type OnMoveStart = OnMove;
export type OnMoveEnd = OnMove;
export type OnViewportChange = (viewport: Viewport) => void;
export type OnSelectionDrag<NodeType extends NodeBase = NodeBase> = (
  event: MouseEvent | TouchEvent | PointerEvent,
  nodes: NodeType[],
) => void;
export type OnReconnect<EdgeType extends EdgeBase = EdgeBase> = (
  oldEdge: EdgeType,
  newConnection: Connection,
) => void;

export type ViewportHelperFunctionOptions = {
  duration?: number;
  interpolate?: 'smooth' | 'linear';
  ease?: (t: number) => number;
};
export type SetCenterOptions = ViewportHelperFunctionOptions & { zoom?: number };
export type FitBoundsOptions = ViewportHelperFunctionOptions & { padding?: Padding };

export type FitViewOptionsBase<NodeType extends NodeBase = NodeBase> = {
  padding?: Padding;
  includeHiddenNodes?: boolean;
  minZoom?: number;
  maxZoom?: number;
  duration?: number;
  ease?: (t: number) => number;
  interpolate?: 'smooth' | 'linear';
  nodes?: (Partial<NodeType> & { id: string })[];
};

export type NodeLookup<NodeType extends InternalNodeBase = InternalNodeBase> = Map<string, NodeType>;
export type ParentLookup<NodeType extends InternalNodeBase = InternalNodeBase> = Map<
  string,
  Map<string, NodeType>
>;
export type EdgeLookup<EdgeType extends EdgeBase = EdgeBase> = Map<string, EdgeType>;
export type ConnectionLookup = Map<string, Map<string, NodeConnection>>;

export type InternalNodeUpdate = {
  id: string;
  nodeElement: HTMLDivElement;
  force?: boolean;
};

export type ParentExpandChild = {
  id: string;
  parentId: string;
  rect: Rect;
};

export type PanZoomTransformOptions = {
  duration?: number;
  ease?: (t: number) => number;
  interpolate?: 'smooth' | 'linear';
};

export type PanZoomInstance = {
  setViewport: (viewport: Viewport, options?: PanZoomTransformOptions) => Promise<boolean>;
  setViewportConstrained: (
    viewport: Viewport,
    extent: CoordinateExtent,
    translateExtent: CoordinateExtent,
  ) => Promise<{ x: number; y: number; k: number } | undefined>;
  getViewport: () => Viewport;
  syncViewport?: (viewport: Viewport) => void;
  zoomTo?: (zoom: number, options?: PanZoomTransformOptions) => Promise<boolean>;
  zoomBy?: (factor: number, options?: PanZoomTransformOptions) => Promise<boolean>;
  panBy?: (dx: number, dy: number) => boolean;
  destroy: () => void;
};

export type FitViewParamsBase<NodeType extends NodeBase = NodeBase> = {
  nodes: NodeLookup<InternalNodeBase<NodeType>>;
  width: number;
  height: number;
  panZoom: PanZoomInstance;
  minZoom: number;
  maxZoom: number;
};

export type OnBeforeDeleteBase<
  NodeType extends NodeBase = NodeBase,
  EdgeType extends EdgeBase = EdgeBase,
> = ({
  nodes,
  edges,
}: {
  nodes: NodeType[];
  edges: EdgeType[];
}) => Promise<boolean | { nodes: NodeType[]; edges: EdgeType[] }>;

export type ElementChangeType<ElementType extends NodeBase | EdgeBase> =
  | NodeChange<ElementType & NodeBase>
  | EdgeChange<ElementType & EdgeBase>;

export type GetEdgeId = (params: Connection | EdgeBase) => string;

export type AddEdgeOptions = {
  getEdgeId?: GetEdgeId;
  onError?: OnError;
};

export type ReconnectEdgeOptions = {
  shouldReplaceId?: boolean;
  getEdgeId?: GetEdgeId;
  onError?: OnError;
};

export type ControlPosition =
  | 'top'
  | 'right'
  | 'bottom'
  | 'left'
  | 'top-left'
  | 'top-right'
  | 'bottom-left'
  | 'bottom-right';
export type ControlLinePosition = 'top' | 'right' | 'bottom' | 'left';
export type ResizeControlDirection = 'horizontal' | 'vertical';

export const XY_RESIZER_HANDLE_POSITIONS: ControlPosition[] = [
  'top-left',
  'top-right',
  'bottom-left',
  'bottom-right',
];
export const XY_RESIZER_LINE_POSITIONS: ControlLinePosition[] = ['top', 'right', 'bottom', 'left'];

export enum ResizeControlVariant {
  Handle = 'handle',
  Line = 'line',
}

export type ResizeParams = {
  x: number;
  y: number;
  width: number;
  height: number;
};

export type ResizeParamsWithDirection = ResizeParams & {
  direction: [number, number];
};

export type ResizeDragEvent = PointerEvent | MouseEvent | TouchEvent;
export type ShouldResize = (event: ResizeDragEvent, params: ResizeParamsWithDirection) => boolean;
export type OnResizeStart = (event: ResizeDragEvent, params: ResizeParams) => void;
export type OnResize = (event: ResizeDragEvent, params: ResizeParamsWithDirection) => void;
export type OnResizeEnd = (event: ResizeDragEvent, params: ResizeParams) => void;

export type DimensionChange = {
  id: string;
  type: 'dimensions';
  dimensions?: Dimensions;
  resizing?: boolean;
  setAttributes?: boolean | 'width' | 'height';
};
export type PositionChange = {
  id: string;
  type: 'position';
  position?: XYPosition;
  positionAbsolute?: XYPosition;
  dragging?: boolean;
};
export type SelectionChange = {
  id: string;
  type: 'select';
  selected: boolean;
};
export type RemoveChange = { id: string; type: 'remove' };
export type AddChange<T> = { id: string; item: T; type: 'add'; index?: number };
export type ReplaceChange<T> = { id: string; item: T; type: 'replace' };
export type UpdateChange<T> = { id: string; item: Partial<T>; type: 'update' };
export type DataChange<Data = Record<string, unknown>> =
  | { id: string; type: 'data'; data: Partial<Data>; replace?: false }
  | { id: string; type: 'data'; data: Data; replace: true };

export type NodeChange<NodeType extends NodeBase = NodeBase> =
  | DimensionChange
  | PositionChange
  | SelectionChange
  | RemoveChange
  | AddChange<NodeType>
  | ReplaceChange<NodeType>
  | UpdateChange<NodeType>
  | DataChange<NodeType['data']>;

export type EdgeChange<EdgeType extends EdgeBase = EdgeBase> =
  | SelectionChange
  | RemoveChange
  | AddChange<EdgeType>
  | ReplaceChange<EdgeType>
  | UpdateChange<EdgeType>
  | DataChange<NonNullable<EdgeType['data']>>;

export type EngineMetrics = {
  nodeCount: number;
  edgeCount: number;
  visibleNodeCount: number;
  visibleEdgeCount: number;
  nodesInitialized: boolean;
  zoom: number;
  lastAdoptMs: number;
};

export type MiniMapNodeRect = {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
  selected: boolean;
  nodeType?: string;
};

export type MiniMapViewport = {
  viewBox: string;
  x: number;
  y: number;
  width: number;
  height: number;
  viewScale: number;
  viewBb: Rect;
  maskPath: string;
};

export type MiniMapLayout = MiniMapViewport & {
  nodes: MiniMapNodeRect[];
};

export type ViewportFrameResult = {
  viewport: Viewport;
  visibleNodeIds: string[];
  visibleEdgeIds: string[];
  miniMapViewport: MiniMapViewport;
};

export type EdgePathBatchResult = {
  paths: string[];
  labels: Float64Array;
};

export const PositionCode: Record<Position, number> = {
  [Position.Left]: 0,
  [Position.Top]: 1,
  [Position.Right]: 2,
  [Position.Bottom]: 3,
};

export type AriaLabelConfig = {
  'node.a11yDescription.default': string;
  'node.a11yDescription.keyboardDisabled': string;
  'node.a11yDescription.ariaLiveMessage': (params: {
    direction: string;
    x: number;
    y: number;
  }) => string;
  'edge.a11yDescription.default': string;
  'controls.ariaLabel': string;
  'controls.zoomIn.ariaLabel': string;
  'controls.zoomOut.ariaLabel': string;
  'controls.fitView.ariaLabel': string;
  'controls.interactive.ariaLabel': string;
  'minimap.ariaLabel': string;
  'handle.ariaLabel': string;
};

export type DefaultEdgeOptionsBase<EdgeType extends EdgeBase = EdgeBase> = Omit<
  EdgeType,
  'id' | 'source' | 'target' | 'sourceHandle' | 'targetHandle' | 'selected'
>;

export type DistributivePick<T, K extends string> = T extends unknown
  ? { [P in Extract<keyof T, K>]: T[P] }
  : never;

export type Optional<T, K extends keyof T> = Pick<Partial<T>, K> & Omit<T, K>;

export type EdgeToolbarBaseProps = {
  x: number;
  y: number;
  isVisible?: boolean;
  alignX?: EdgeToolbarAlignX;
  alignY?: EdgeToolbarAlignY;
};

export type FitBounds = (bounds: Rect, options?: FitBoundsOptions) => Promise<boolean>;
export type GetViewport = () => Viewport;
export type GetZoom = () => number;
export type PanBy = (delta: XYPosition) => Promise<boolean>;
export type Project = (position: XYPosition) => XYPosition;
export type SetCenter = (x: number, y: number, options?: SetCenterOptions) => Promise<boolean>;
export type SetViewport = (viewport: Viewport, options?: ViewportHelperFunctionOptions) => Promise<boolean>;
export type ZoomInOut = (options?: ViewportHelperFunctionOptions) => Promise<boolean>;
export type ZoomTo = (zoomLevel: number, options?: ViewportHelperFunctionOptions) => Promise<boolean>;

export type UpdateConnection<NodeType extends InternalNodeBase = InternalNodeBase> = (
  params: ConnectionState<NodeType>,
) => void;
export type UpdateNodeInternals = (nodeId: string | string[]) => void;
export type UpdateNodePositions<NodeType extends InternalNodeBase = InternalNodeBase> = (
  dragItems: Map<string, NodeDragItem | NodeType>,
  dragging?: boolean,
) => void;

export type HandleProps = {
  type: HandleType;
  position: Position;
  isConnectable?: boolean;
  isConnectableStart?: boolean;
  isConnectableEnd?: boolean;
  isValidConnection?: IsValidConnection;
  id?: string | null;
};

export type NodeBounds = XYPosition & {
  width: number | null;
  height: number | null;
};

export type NodeProps<NodeType extends NodeBase = NodeBase> = NodeType extends unknown
  ? Pick<
      NodeType,
      'id' | 'data' | 'width' | 'height' | 'sourcePosition' | 'targetPosition' | 'dragHandle' | 'parentId'
    > &
      Required<
        Pick<NodeType, 'type' | 'dragging' | 'zIndex' | 'selectable' | 'deletable' | 'selected' | 'draggable'>
      > & {
        isConnectable: boolean;
        positionAbsoluteX: number;
        positionAbsoluteY: number;
      }
  : never;

export type OnReconnectStart<EdgeType extends EdgeBase = EdgeBase> = (
  event: MouseEvent | TouchEvent | PointerEvent,
  edge: EdgeType,
  handleType: HandleType,
) => void;

export type OnReconnectEnd<NodeType extends NodeBase = NodeBase, EdgeType extends EdgeBase = EdgeBase> = (
  event: MouseEvent | TouchEvent | PointerEvent,
  edge: EdgeType,
  handleType: HandleType,
  connectionState: FinalConnectionState<InternalNodeBase<NodeType>>,
) => void;

export type UseNodeConnectionsParams = {
  id?: string;
  onConnect?: (connections: NodeConnection[]) => void;
  onDisconnect?: (connections: NodeConnection[]) => void;
} & (
  | {
      handleType: HandleType;
      handleId?: string;
    }
  | { handleType?: HandleType; handleId?: never }
);

export type OnDraggingChange = (dragging: boolean) => void;
export type OnPanZoom = (event: MouseEvent | TouchEvent | WheelEvent | null, viewport: Viewport) => void;
export type OnTransformChange = (transform: Transform) => void;

export type PanZoomParams = {
  domNode: Element;
  minZoom: number;
  maxZoom: number;
  viewport: Viewport;
  translateExtent: CoordinateExtent;
  onDraggingChange: OnDraggingChange;
  onPanZoomStart?: OnPanZoom;
  onPanZoom?: OnPanZoom;
  onPanZoomEnd?: OnPanZoom;
};

export type PanZoomUpdateOptions = {
  noWheelClassName: string;
  noPanClassName: string;
  onPaneContextMenu?: (event: MouseEvent) => void;
  preventScrolling: boolean;
  panActivationKeyPressed?: boolean;
  panOnScroll: boolean;
  panOnDrag: boolean | number[];
  panOnScrollMode: PanOnScrollMode;
  panOnScrollSpeed: number;
  userSelectionActive: boolean;
  zoomOnPinch: boolean;
  zoomOnScroll: boolean;
  zoomOnDoubleClick: boolean;
  zoomActivationKeyPressed: boolean;
  lib: string;
  onTransformChange: OnTransformChange;
  connectionInProgress: boolean;
  paneDragThreshold: number;
};

export type DragUpdateParams = {
  noDragClassName?: string;
  handleSelector?: string;
  isSelectable?: boolean;
  nodeId?: string;
  domNode: Element;
};

export type OnDrag<NodeType extends NodeBase = NodeBase> = (
  event: MouseEvent | TouchEvent | PointerEvent,
  dragItems: Map<string, NodeDragItem>,
  node: NodeType,
  nodes: NodeType[],
) => void;

export type UseDragEvent = PointerEvent | MouseEvent | TouchEvent;

export type ZoomPanValues = {
  isZoomingOrPanning: boolean;
  prevViewport: Viewport;
  mouseButton: number;
  timerId: ReturnType<typeof setTimeout> | undefined;
  panScrollTimeout: ReturnType<typeof setTimeout> | undefined;
  isPanScrolling: boolean;
  pointerDrag: {
    isTouch: boolean;
    touchId: number | null;
    startX: number;
    startY: number;
    startTransform: Transform;
    thresholdCrossed: boolean;
    lastMove: Event | null;
    moveStarted: boolean;
    dragging: boolean;
  } | null;
};
