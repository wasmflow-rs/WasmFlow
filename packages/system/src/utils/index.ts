import type {
  AddEdgeOptions,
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
  NodeLookup,
  NodeOrigin,
  OnBeforeDeleteBase,
  Padding,
  Position,
  ReconnectEdgeOptions,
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
export * from './general';
export * from './connections';
export * from './elements-data';
export * from './graph';
export * from './store';

import { errorMessages } from './constants';
import { boxToRect, getBoundsOfBoxes, nodeToBox } from './general';
import { isInternalNodeBase } from './graph';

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
  options?: AddEdgeOptions,
): EdgeType[] {
  if (!edgeParams.source || !edgeParams.target) {
    options?.onError?.('006', errorMessages.error006());
    return edges;
  }

  const edgeIdGenerator = options?.getEdgeId || getEdgeId;
  const candidate = isEdgeBase(edgeParams)
    ? { ...edgeParams }
    : ({ ...edgeParams, id: edgeIdGenerator(edgeParams) } as EdgeType);

  const res = getWasm().addEdge(candidate, edges) as {
    items: EdgeType[];
    diagnostic?: { id: string; message: string } | null;
    changed: boolean;
  };
  if (res.diagnostic) {
    options?.onError?.(res.diagnostic.id, res.diagnostic.message);
  }
  return res.changed ? res.items : edges;
}

export function reconnectEdge<EdgeType extends EdgeBase = EdgeBase>(
  oldEdge: EdgeType,
  newConnection: Connection,
  edges: EdgeType[],
  options: ReconnectEdgeOptions = { shouldReplaceId: true },
): EdgeType[] {
  if (!newConnection.source || !newConnection.target) {
    options.onError?.('006', errorMessages.error006());
    return edges;
  }

  const shouldReplaceId = options.shouldReplaceId ?? true;
  const customEdgeId = shouldReplaceId && options.getEdgeId ? options.getEdgeId(newConnection) : undefined;
  const res = getWasm().reconnectEdge(
    oldEdge,
    newConnection,
    edges,
    shouldReplaceId,
    customEdgeId,
  ) as {
    items: EdgeType[];
    diagnostic?: { id: string; message: string } | null;
    changed: boolean;
  };
  if (res.diagnostic) {
    options.onError?.(res.diagnostic.id, res.diagnostic.message);
  }
  return res.changed ? res.items : edges;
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

export type GetNodesBoundsParams<NodeType extends NodeBase = NodeBase> = {
  nodeOrigin?: NodeOrigin;
  nodeLookup?: NodeLookup<InternalNodeBase<NodeType>>;
};

export function getNodesBounds<NodeType extends NodeBase = NodeBase>(
  nodes: (NodeType | InternalNodeBase<NodeType> | string)[],
  params: GetNodesBoundsParams<NodeType> = { nodeOrigin: [0, 0] },
): Rect {
  if (nodes.length === 0) {
    return { x: 0, y: 0, width: 0, height: 0 };
  }

  if (!params.nodeLookup) {
    const concreteNodes = nodes.filter((n): n is NodeType | InternalNodeBase<NodeType> => typeof n !== 'string');
    if (concreteNodes.length === 0) {
      return { x: 0, y: 0, width: 0, height: 0 };
    }
    return getWasm().getNodesBounds(concreteNodes, params.nodeOrigin) as Rect;
  }

  let hasNode = false;
  let box = { x: Infinity, y: Infinity, x2: -Infinity, y2: -Infinity };
  for (const nodeOrId of nodes) {
    const currentNode =
      typeof nodeOrId === 'string'
        ? params.nodeLookup.get(nodeOrId)
        : !isInternalNodeBase(nodeOrId)
          ? params.nodeLookup.get(nodeOrId.id)
          : nodeOrId;
    if (!currentNode) {
      continue;
    }
    hasNode = true;
    box = getBoundsOfBoxes(box, nodeToBox(currentNode, params.nodeOrigin));
  }

  return hasNode ? boxToRect(box) : { x: 0, y: 0, width: 0, height: 0 };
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
  nodesToRemove?: Partial<NodeType>[];
  edgesToRemove?: Partial<EdgeType>[];
  nodes: NodeType[];
  edges: EdgeType[];
  onBeforeDelete?: undefined;
}): { nodes: NodeType[]; edges: EdgeType[] };
export function getElementsToRemove<NodeType extends NodeBase = NodeBase, EdgeType extends EdgeBase = EdgeBase>(params: {
  nodesToRemove?: Partial<NodeType>[];
  edgesToRemove?: Partial<EdgeType>[];
  nodes: NodeType[];
  edges: EdgeType[];
  onBeforeDelete: OnBeforeDeleteBase<NodeType, EdgeType>;
}): Promise<{ nodes: NodeType[]; edges: EdgeType[] }>;
export function getElementsToRemove<NodeType extends NodeBase = NodeBase, EdgeType extends EdgeBase = EdgeBase>(params: {
  nodesToRemove?: Partial<NodeType>[];
  edgesToRemove?: Partial<EdgeType>[];
  nodes: NodeType[];
  edges: EdgeType[];
  onBeforeDelete?: OnBeforeDeleteBase<NodeType, EdgeType>;
}): { nodes: NodeType[]; edges: EdgeType[] } | Promise<{ nodes: NodeType[]; edges: EdgeType[] }> {
  const nodeIds = (params.nodesToRemove ?? [])
    .map((n) => n.id)
    .filter((id): id is string => typeof id === 'string');
  const edgeIds = (params.edgesToRemove ?? [])
    .map((e) => e.id)
    .filter((id): id is string => typeof id === 'string');

  const result = getWasm().getElementsToRemove(
    nodeIds,
    edgeIds,
    params.nodes,
    params.edges,
  ) as { nodes: NodeType[]; edges: EdgeType[] };

  if (!params.onBeforeDelete) {
    return result;
  }

  return Promise.resolve(params.onBeforeDelete(result)).then((res) => {
    if (typeof res === 'boolean') {
      return res ? result : { nodes: [], edges: [] };
    }
    return res;
  });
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
