// main component
export { SvelteFlow, WasmFlow } from './container/SvelteFlow/index.js';
export * from './container/SvelteFlow/types.js';

// core components
export * from './container/Panel/index.js';
export * from './components/SvelteFlowProvider/index.js';
export * from './components/ViewportPortal/index.js';
export {
  BezierEdge,
  SimpleBezierEdge,
  StepEdge,
  SmoothStepEdge,
  StraightEdge,
  BaseEdge,
} from './components/edges/index.js';
export * from './components/Handle/index.js';
export * from './components/EdgeLabel/index.js';
export * from './components/EdgeReconnectAnchor/index.js';
export {
  DefaultNode,
  InputNode,
  OutputNode,
  GroupNode,
} from './components/nodes/index.js';
export { NodeWrapper } from './components/NodeWrapper/index.js';
export { EdgeWrapper } from './components/EdgeWrapper/index.js';
export { ConnectionLine } from './components/ConnectionLine/index.js';
export { UserSelection } from './components/UserSelection/index.js';
export { NodesSelection } from './components/NodesSelection/index.js';
export { A11yDescriptions } from './components/A11yDescriptions/index.js';
export { Attribution } from './components/Attribution/index.js';

// plugins
export * from './plugins/Controls/index.js';
export * from './plugins/Background/index.js';
export * from './plugins/Minimap/index.js';
export * from './plugins/NodeToolbar/index.js';
export * from './plugins/EdgeToolbar/index.js';
export * from './plugins/NodeResizer/index.js';

// store
export { useSvelteFlowStore, createSvelteFlowStore } from './store/index.js';

// utils
export * from './utils/index.js';

// hooks
export * from './hooks/useSvelteFlow.svelte.js';
export * from './hooks/useUpdateNodeInternals.svelte.js';
export * from './hooks/useConnection.svelte.js';
export * from './hooks/useNodesEdgesViewport.svelte.js';
export * from './hooks/useNodeConnections.svelte.js';
export * from './hooks/useNodesData.svelte.js';
export * from './hooks/useEdgesData.svelte.js';
export * from './hooks/useInternalNode.svelte.js';
export * from './hooks/useInitialized.svelte.js';
export * from './hooks/useOnSelectionChange.svelte.js';

// actions
export * from './actions/portal/index.js';

// types
export type {
  Edge,
  EdgeProps,
  BaseEdgeProps,
  BezierEdgeProps,
  SimpleBezierEdgeProps,
  SmoothStepEdgeProps,
  StepEdgeProps,
  StraightEdgeProps,
  EdgeTypes,
  DefaultEdgeOptions,
  BuiltInEdge,
} from './types/edges.js';
export type * from './types/general.js';
export type { Node, NodeTypes, BuiltInNode, NodeProps, InternalNode } from './types/nodes.js';
export * from './types/events.js';
export type { SvelteFlowStore } from './store/types.js';

// system types & enums
export {
  type Align,
  type SmoothStepPathOptions,
  type BezierPathOptions,
  type StepPathOptions,
  ConnectionLineType,
  type EdgeMarker,
  type EdgeMarkerType,
  MarkerType,
  type OnMove,
  type OnMoveStart,
  type OnMoveEnd,
  type Connection,
  ConnectionMode,
  type OnConnectStartParams,
  type OnConnectStart,
  type OnConnect,
  type OnConnectEnd,
  type Viewport,
  type SnapGrid,
  PanOnScrollMode,
  type ViewportHelperFunctionOptions,
  type SetCenterOptions,
  type FitBoundsOptions,
  type PanelPosition,
  SelectionMode,
  type SelectionRect,
  type OnError,
  type NodeOrigin,
  type OnSelectionDrag,
  Position,
  type XYPosition,
  type XYZPosition,
  type Dimensions,
  type Rect,
  type Box,
  type Transform,
  type CoordinateExtent,
  type ColorMode,
  type ShouldResize,
  type OnResizeStart,
  type OnResize,
  type OnResizeEnd,
  type OnReconnect,
  type ControlPosition,
  type ControlLinePosition,
  ResizeControlVariant,
  type ResizeParams,
  type ResizeParamsWithDirection,
  type ResizeDragEvent,
  type IsValidConnection,
  type NodeConnection,
  type AriaLabelConfig,
  type FitBounds,
  type SetCenter,
  type SetViewport,
  type HandleBounds,
  type ZIndexMode,
  type NodeHandle,
  type EngineMetrics,
  type MiniMapLayout,
  type MiniMapNodeRect,
  type ComputedEdgeGeometry,
  NodeChangeset,
  EdgeChangeset,
} from '@wasmflow/system';

// system utils & WASM lifecycle
export {
  initWasm,
  initWasmSync,
  isWasmInitialized,
  getWasm,
  WasmFlowEngine,
  type GetBezierPathParams,
  type GetSimpleBezierPathParams,
  type GetSmoothStepPathParams,
  type GetStepPathParams,
  type GetStraightPathParams,
  getBezierEdgeCenter,
  getBezierPath,
  getSimpleBezierPath,
  getEdgeCenter,
  getSmoothStepPath,
  getStepPath,
  getStraightPath,
  getViewportForBounds,
  getNodesBounds,
  getIncomers,
  getOutgoers,
  getConnectedEdges,
  getElementsToRemove,
  getEdgeId,
  getMarkerId,
  createMarkerIds,
  getNodeToolbarTransform,
  getEdgeToolbarTransform,
  calcAutoPan,
  snapPosition,
  pointToRendererPoint,
  rendererPointToPoint,
  getDimensionsAfterResize,
  getConnectionStatus,
  applyNodeChanges,
  applyEdgeChanges,
  addChange,
  dataChange,
  dimensionChange,
  positionChange,
  removeChange,
  replaceChange,
  selectionChange,
  updateChange,
  isNodeBase,
  isEdgeBase,
} from '@wasmflow/system';
