import type {
  Align,
  Connection,
  ControlPosition,
  CoordinateExtent,
  Dimensions,
  EdgeBase,
  EdgeMarkerType,
  EdgePathResult,
  EdgeToolbarAlignX,
  EdgeToolbarAlignY,
  InternalNodeBase,
  MarkerProps,
  NodeBase,
  NodeOrigin,
  OnError,
  Padding,
  Position,
  Rect,
  ResizeParams,
  SnapGrid,
  Transform,
  Viewport,
  XYPosition,
  ZIndexMode,
} from '../types';
import { getWasm } from '../wasm';

export * from './constants';
export * from './dom';
export * from './events';

export type GetBezierPathParams = {
  sourceX: number;
  sourceY: number;
  sourcePosition?: Position;
  targetX: number;
  targetY: number;
  targetPosition?: Position;
  curvature?: number;
};

export type GetSimpleBezierPathParams = Omit<GetBezierPathParams, 'curvature'>;

export type GetSmoothStepPathParams = {
  sourceX: number;
  sourceY: number;
  sourcePosition?: Position;
  targetX: number;
  targetY: number;
  targetPosition?: Position;
  borderRadius?: number;
  centerX?: number;
  centerY?: number;
  offset?: number;
  stepPosition?: number;
};

export type GetStepPathParams = Omit<GetSmoothStepPathParams, 'borderRadius' | 'centerX' | 'centerY' | 'stepPosition'>;

export type GetStraightPathParams = {
  sourceX: number;
  sourceY: number;
  targetX: number;
  targetY: number;
};

function toTuple(res: EdgePathResult): [string, number, number, number, number] {
  return [res.path, res.labelX, res.labelY, res.offsetX, res.offsetY];
}

export function getBezierPath({
  sourceX,
  sourceY,
  sourcePosition,
  targetX,
  targetY,
  targetPosition,
  curvature,
}: GetBezierPathParams): [string, number, number, number, number] {
  return toTuple(
    getWasm().getBezierPath(sourceX, sourceY, sourcePosition, targetX, targetY, targetPosition, curvature) as EdgePathResult,
  );
}

export function getBezierEdgeCenter(params: {
  sourceX: number;
  sourceY: number;
  targetX: number;
  targetY: number;
  sourceControlX: number;
  sourceControlY: number;
  targetControlX: number;
  targetControlY: number;
}): [number, number, number, number] {
  return getWasm().getBezierEdgeCenter(
    params.sourceX,
    params.sourceY,
    params.targetX,
    params.targetY,
    params.sourceControlX,
    params.sourceControlY,
    params.targetControlX,
    params.targetControlY,
  ) as [number, number, number, number];
}

export function getSimpleBezierPath({
  sourceX,
  sourceY,
  sourcePosition,
  targetX,
  targetY,
  targetPosition,
}: GetSimpleBezierPathParams): [string, number, number, number, number] {
  return toTuple(
    getWasm().getSimpleBezierPath(sourceX, sourceY, sourcePosition, targetX, targetY, targetPosition) as EdgePathResult,
  );
}

export function getStraightPath({
  sourceX,
  sourceY,
  targetX,
  targetY,
}: GetStraightPathParams): [string, number, number, number, number] {
  return toTuple(getWasm().getStraightPath(sourceX, sourceY, targetX, targetY) as EdgePathResult);
}

export function getSmoothStepPath({
  sourceX,
  sourceY,
  sourcePosition,
  targetX,
  targetY,
  targetPosition,
  borderRadius,
  centerX,
  centerY,
  offset,
  stepPosition,
}: GetSmoothStepPathParams): [string, number, number, number, number] {
  return toTuple(
    getWasm().getSmoothStepPath(
      sourceX,
      sourceY,
      sourcePosition,
      targetX,
      targetY,
      targetPosition,
      borderRadius,
      centerX,
      centerY,
      offset,
      stepPosition,
    ) as EdgePathResult,
  );
}

export function getStepPath({
  sourceX,
  sourceY,
  sourcePosition,
  targetX,
  targetY,
  targetPosition,
  offset,
}: GetStepPathParams): [string, number, number, number, number] {
  return toTuple(
    getWasm().getStepPath(sourceX, sourceY, sourcePosition, targetX, targetY, targetPosition, offset) as EdgePathResult,
  );
}

export function getEdgeCenter(params: GetStraightPathParams): [number, number, number, number] {
  return getWasm().getEdgeCenter(params.sourceX, params.sourceY, params.targetX, params.targetY) as [
    number,
    number,
    number,
    number,
  ];
}

export function getElevatedEdgeZIndex(params: {
  sourceNode: InternalNodeBase;
  targetNode: InternalNodeBase;
  selected?: boolean;
  zIndex?: number;
  elevateOnSelect?: boolean;
  zIndexMode?: ZIndexMode;
}): number {
  return getWasm().getElevatedEdgeZIndex(
    params.sourceNode,
    params.targetNode,
    params.selected ?? false,
    params.zIndex ?? 0,
    params.elevateOnSelect ?? false,
    params.zIndexMode ?? 'basic',
  );
}

export function getEdgeId(params: Connection | EdgeBase): string {
  return getWasm().getEdgeId(
    params.source,
    params.sourceHandle ?? undefined,
    params.target,
    params.targetHandle ?? undefined,
  );
}

export function addEdge<EdgeType extends EdgeBase = EdgeBase>(
  edgeParams: EdgeType | Connection,
  edges: EdgeType[],
  options?: { onError?: OnError },
): EdgeType[] {
  const res = getWasm().addEdge(edgeParams, edges) as {
    items: EdgeType[];
    diagnostic?: { id: string; message: string } | null;
  };
  if (res.diagnostic) {
    options?.onError?.(res.diagnostic.id, res.diagnostic.message);
  }
  return res.items;
}

export function reconnectEdge<EdgeType extends EdgeBase = EdgeBase>(
  oldEdge: EdgeType,
  newConnection: Connection,
  edges: EdgeType[],
  options?: { shouldReplaceId?: boolean; onError?: OnError },
): EdgeType[] {
  const res = getWasm().reconnectEdge(
    oldEdge,
    newConnection,
    edges,
    options?.shouldReplaceId ?? true,
  ) as {
    items: EdgeType[];
    diagnostic?: { id: string; message: string } | null;
  };
  if (res.diagnostic) {
    options?.onError?.(res.diagnostic.id, res.diagnostic.message);
  }
  return res.items;
}

export function getMarkerId(marker: EdgeMarkerType | undefined, id?: string | null): string {
  if (!marker) {
    return '';
  }
  return getWasm().getMarkerId(marker, id ?? undefined);
}

export function createMarkerIds(
  edges: EdgeBase[],
  options: {
    id?: string | null;
    defaultColor?: string | null;
    defaultMarkerStart?: EdgeMarkerType;
    defaultMarkerEnd?: EdgeMarkerType;
  } = {},
): MarkerProps[] {
  return getWasm().createMarkerIds(
    edges,
    options.id ?? undefined,
    options.defaultColor ?? undefined,
    options.defaultMarkerStart,
    options.defaultMarkerEnd,
  ) as MarkerProps[];
}

export function getViewportForBounds(
  bounds: Rect,
  width: number,
  height: number,
  minZoom = 0,
  maxZoom = Infinity,
  padding: Padding = 0,
): Viewport {
  return getWasm().getViewportForBounds(bounds, width, height, minZoom, maxZoom, padding) as Viewport;
}

export function getNodesBounds<NodeType extends NodeBase = NodeBase>(
  nodes: NodeType[],
  params?: { nodeOrigin?: NodeOrigin },
): Rect {
  return getWasm().getNodesBounds(nodes, params?.nodeOrigin) as Rect;
}

export function getIncomers<NodeType extends NodeBase = NodeBase, EdgeType extends EdgeBase = EdgeBase>(
  node: NodeType | { id: string },
  nodes: NodeType[],
  edges: EdgeType[],
): NodeType[] {
  return getWasm().getIncomers(node.id, nodes, edges) as NodeType[];
}

export function getOutgoers<NodeType extends NodeBase = NodeBase, EdgeType extends EdgeBase = EdgeBase>(
  node: NodeType | { id: string },
  nodes: NodeType[],
  edges: EdgeType[],
): NodeType[] {
  return getWasm().getOutgoers(node.id, nodes, edges) as NodeType[];
}

export function getConnectedEdges<NodeType extends NodeBase = NodeBase, EdgeType extends EdgeBase = EdgeBase>(
  nodes: (NodeType | { id: string })[],
  edges: EdgeType[],
): EdgeType[] {
  return getWasm().getConnectedEdges(
    nodes.map((n) => n.id),
    edges,
  ) as EdgeType[];
}

export function getElementsToRemove<NodeType extends NodeBase = NodeBase, EdgeType extends EdgeBase = EdgeBase>(params: {
  nodesToRemove?: (Partial<NodeType> & { id: string })[];
  edgesToRemove?: (Partial<EdgeType> & { id: string })[];
  nodes: NodeType[];
  edges: EdgeType[];
}): { nodes: NodeType[]; edges: EdgeType[] } {
  return getWasm().getElementsToRemove(
    (params.nodesToRemove ?? []).map((n) => n.id),
    (params.edgesToRemove ?? []).map((e) => e.id),
    params.nodes,
    params.edges,
  ) as { nodes: NodeType[]; edges: EdgeType[] };
}

export function getNodeToolbarTransform(
  nodeRect: Rect,
  viewport: Viewport,
  position: Position,
  offset: number,
  align: Align,
): string {
  return getWasm().getNodeToolbarTransform(nodeRect, viewport, position, offset, align);
}

export function getEdgeToolbarTransform(
  x: number,
  y: number,
  zoom: number,
  alignX: EdgeToolbarAlignX = 'center',
  alignY: EdgeToolbarAlignY = 'center',
): string {
  return getWasm().getEdgeToolbarTransform(x, y, zoom, alignX, alignY);
}

export function calcAutoPan(
  pos: XYPosition,
  bounds: Dimensions,
  speed = 15,
  distance = 40,
): [number, number] {
  return getWasm().calcAutoPan(pos, bounds, speed, distance) as [number, number];
}

export function snapPosition(position: XYPosition, snapGrid: SnapGrid = [1, 1]): XYPosition {
  return getWasm().snapPosition(position, snapGrid) as XYPosition;
}

export function pointToRendererPoint(
  point: XYPosition,
  transform: Transform,
  snapToGrid = false,
  snapGrid: SnapGrid = [1, 1],
): XYPosition {
  return getWasm().pointToRendererPoint(point, transform, snapToGrid, snapGrid) as XYPosition;
}

export function rendererPointToPoint(point: XYPosition, transform: Transform): XYPosition {
  return getWasm().rendererPointToPoint(point, transform) as XYPosition;
}

export function getDimensionsAfterResize(params: {
  startValues: ResizeParams & { pointerX: number; pointerY: number; aspectRatio: number };
  controlPosition: ControlPosition;
  pointerPosition: XYPosition;
  boundaries?: { minWidth: number; maxWidth: number; minHeight: number; maxHeight: number };
  keepAspectRatio?: boolean;
  nodeOrigin?: NodeOrigin;
  extent?: CoordinateExtent;
  childExtent?: CoordinateExtent;
}): ResizeParams {
  return getWasm().getDimensionsAfterResize(
    params.startValues,
    params.controlPosition,
    params.pointerPosition,
    params.boundaries,
    params.keepAspectRatio ?? false,
    params.nodeOrigin,
    params.extent,
    params.childExtent,
  ) as ResizeParams;
}

export function isNodeBase<NodeType extends NodeBase = NodeBase>(element: unknown): element is NodeType {
  return (
    Boolean(element) &&
    typeof element === 'object' &&
    'id' in (element as object) &&
    'position' in (element as object) &&
    !('source' in (element as object)) &&
    !('target' in (element as object))
  );
}

export function isEdgeBase<EdgeType extends EdgeBase = EdgeBase>(element: unknown): element is EdgeType {
  return (
    Boolean(element) &&
    typeof element === 'object' &&
    'id' in (element as object) &&
    'source' in (element as object) &&
    'target' in (element as object)
  );
}

export function getConnectionStatus(isValid: boolean | null): 'valid' | 'invalid' | null {
  return isValid === null ? null : isValid ? 'valid' : 'invalid';
}
