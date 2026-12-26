export * from './components/Background';
export * from './components/Controls';

export { default as BaseEdge } from './components/Edges/BaseEdge.vue';
export { default as BezierEdge } from './components/Edges/BezierEdge';
export { default as EdgeLabelRenderer } from './components/Edges/EdgeLabelRenderer.vue';
export { default as EdgeText } from './components/Edges/EdgeText.vue';
export { default as EdgeWrapper } from './components/Edges/EdgeWrapper';
export { default as SimpleBezierEdge, getSimpleBezierPath } from './components/Edges/SimpleBezierEdge';
export { default as SmoothStepEdge } from './components/Edges/SmoothStepEdge';
export { default as StepEdge } from './components/Edges/StepEdge';
export { default as StraightEdge } from './components/Edges/StraightEdge';
export * from './components/EdgeToolbar';

export { default as Handle } from './components/Handle/Handle.vue';
export { default as ConnectionLine } from './components/ConnectionLine/ConnectionLine.vue';
export { default as UserSelection } from './components/UserSelection/UserSelection.vue';
export { default as NodesSelection } from './components/NodesSelection/NodesSelection.vue';
export { default as DefaultNode } from './components/Nodes/DefaultNode';
export { default as InputNode } from './components/Nodes/InputNode';
export { default as OutputNode } from './components/Nodes/OutputNode';
export { default as GroupNode } from './components/Nodes/GroupNode';
export { default as NodeWrapper } from './components/Nodes/NodeWrapper';
export * from './components/MiniMap';
export * from './components/NodeResizer';
export * from './components/NodeToolbar';
export { default as Panel } from './components/Panel/Panel.vue';
export { default as ViewportPortal } from './components/ViewportPortal/ViewportPortal.vue';

export { setupVueFlow } from './composables/setupVueFlow';
export { storeToRefs } from './composables/storeToRefs';
export { useConnection } from './composables/useConnection';
export { useEdge } from './composables/useEdge';
export { useEdgesData } from './composables/useEdgesData';
export { useHandle } from './composables/useHandle';
export { useInternalNode } from './composables/useInternalNode';
export { useKeyPress } from './composables/useKeyPress';
export { useNode } from './composables/useNode';
export { useNodeConnections } from './composables/useNodeConnections';
export { useNodeId } from './composables/useNodeId';
export { useNodesData } from './composables/useNodesData';
export { useNodesInitialized } from './composables/useNodesInitialized';
export { useVueFlow } from './composables/useVueFlow';
export { useVueFlowStore } from './composables/useVueFlowStore';

export { default as VueFlow } from './container/VueFlow/VueFlow.vue';
export { default as WasmFlow } from './container/VueFlow/VueFlow.vue';
export { default as VueFlowProvider } from './container/VueFlowProvider/VueFlowProvider.vue';
export { NodeId as NodeIdInjection, VueFlow as VueFlowInjection } from './context';

// Runtime prop-declaration factories for JS users
export { connectionLineProps, edgeProps, nodeProps } from './props-objects.gen';
export * from './types';
export { defaultEdgeTypes, defaultNodeTypes } from './utils/defaultNodesEdges';
export { addEdge, reconnectEdge } from './utils/edges';
export { ErrorCode, isErrorOfType, VueFlowError } from './utils/errors';
export { connectionExists, isEdge, isInternalNode, isNode } from './utils/graph';

// Re-export pure helpers from @wasmflow-rs/system + Vue-compatible getNodesInside
export {
  clamp,
  getBoundsOfBoxes,
  getBoundsOfRects,
  isInternalNodeBase,
} from '@wasmflow-rs/system';
export { getNodesInside } from './utils/system-helpers';

// Re-export WASM initialization & engine helpers from @wasmflow-rs/system
export {
  initWasm,
  initWasmSync,
  isWasmInitialized,
  WasmFlowEngine,
} from '@wasmflow-rs/system';

// Re-export path & graph utils from @wasmflow-rs/system
export {
  getBezierEdgeCenter,
  getBezierPath,
  type GetBezierPathParams,
  getEdgeCenter,
  getSmoothStepPath,
  type GetSmoothStepPathParams,
  getStraightPath,
  type GetStraightPathParams,
  getStepPath,
  type GetStepPathParams,
  getConnectedEdges,
  getConnectionStatus,
  getIncomers,
  getMarkerId,
  getNodesBounds,
  getOutgoers,
  getViewportForBounds,
  isEdgeBase,
  isMacOs,
  isNodeBase,
  pointToRendererPoint,
  rendererPointToPoint,
} from '@wasmflow-rs/system';

// Re-export types & runtime values from @wasmflow-rs/system
export {
  type AddChange,
  type Align,
  type AriaLabelConfig,
  type BezierPathOptions,
  type ColorMode,
  type Connection,
  ConnectionLineType,
  ConnectionMode,
  type ConnectionState,
  type CoordinateExtent,
  type DimensionChange,
  type Dimensions,
  EdgeChangeset,
  type EdgeMarker,
  type EdgeMarkerType,
  type EdgePosition,
  type FinalConnectionState,
  type HandleBounds,
  type HandleType,
  type IsValidConnection,
  type MarkerProps,
  MarkerType,
  NodeChangeset,
  type NodeConnection,
  type NodeDragItem,
  type NodeHandleBounds,
  type NodeOrigin,
  type OnConnectStartParams,
  type Padding,
  type PaddingUnit,
  type PaddingWithUnit,
  type PanelPosition,
  PanOnScrollMode,
  Position,
  type PositionChange,
  type Rect,
  type RemoveChange,
  // Runtime enum value export
  ResizeControlVariant,
  type SelectionChange,
  SelectionMode,
  type SelectionRect,
  type SmoothStepPathOptions,
  type SnapGrid,
  type Viewport,
  type ViewportHelperFunctionOptions,
  type XYPosition,
  type ZIndexMode,
} from '@wasmflow-rs/system';
