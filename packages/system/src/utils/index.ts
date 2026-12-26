import {
  Position,
  type AddEdgeOptions,
  type Align,
  type Connection,
  type ConnectionMode,
  type ControlPosition,
  type CoordinateExtent,
  type Dimensions,
  type EdgeBase,
  type EdgeMarkerType,
  type EdgePathBatchResult,
  type EdgePathResult,
  type EdgePosition,
  type EdgeToolbarAlignX,
  type EdgeToolbarAlignY,
  type HandleBounds,
  type InternalNodeBase,
  type MarkerProps,
  type NodeBase,
  type NodeLookup,
  type NodeOrigin,
  type OnBeforeDeleteBase,
  type OnError,
  type Padding,
  type ReconnectEdgeOptions,
  type Rect,
  type ResizeParams,
  type SnapGrid,
  type Transform,
  type Viewport,
  type XYPosition,
  type ZIndexMode,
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
import {
  sanitizeEdgeForWasm,
  sanitizeInternalNodeForWasm,
  sanitizeNodeForWasm,
} from './wasm-sanitize';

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

export type GetControlWithCurvatureParams = {
  pos: Position;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  c: number;
};

export type GetEdgePositionParams = {
  id: string;
  sourceNode: InternalNodeBase;
  sourceHandle: string | null;
  targetNode: InternalNodeBase;
  targetHandle: string | null;
  connectionMode: ConnectionMode;
  onError?: OnError;
};

export type GetEdgeZIndexParams = {
  sourceNode: InternalNodeBase;
  targetNode: InternalNodeBase;
  selected?: boolean;
  zIndex?: number;
  elevateOnSelect?: boolean;
  zIndexMode?: ZIndexMode;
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

export function getBezierPathsBatch(
  coords: Float64Array,
  positions: Uint8Array,
  curvature?: number,
): EdgePathBatchResult {
  return getWasm().getBezierPathsBatch(coords, positions, curvature) as EdgePathBatchResult;
}

export function getSmoothStepPathsBatch(
  coords: Float64Array,
  positions: Uint8Array,
  borderRadius?: number,
  offset?: number,
  stepPosition?: number,
): EdgePathBatchResult {
  return getWasm().getSmoothStepPathsBatch(
    coords,
    positions,
    borderRadius,
    offset,
    stepPosition,
  ) as EdgePathBatchResult;
}

export function getEdgeCenter(params: GetStraightPathParams): [number, number, number, number] {
  return getWasm().getEdgeCenter(params.sourceX, params.sourceY, params.targetX, params.targetY) as [
    number,
    number,
    number,
    number,
  ];
}

export function getElevatedEdgeZIndex({
  sourceNode,
  targetNode,
  selected = false,
  zIndex = 0,
  elevateOnSelect = false,
  zIndexMode = 'basic',
}: GetEdgeZIndexParams): number {
  return getWasm().getElevatedEdgeZIndex(
    sanitizeInternalNodeForWasm(sourceNode),
    sanitizeInternalNodeForWasm(targetNode),
    selected,
    zIndex,
    elevateOnSelect,
    zIndexMode,
  );
}

export function getHandlePosition(
  node: InternalNodeBase,
  handle: HandleBounds | null,
  fallbackPosition: Position = Position.Left,
  center = false,
): XYPosition {
  return getWasm().getHandlePosition(
    sanitizeInternalNodeForWasm(node),
    handle ?? undefined,
    fallbackPosition,
    center,
  ) as XYPosition;
}

export function getEdgePosition(params: GetEdgePositionParams): EdgePosition | null {
  const res = getWasm().getEdgePosition(
    params.id,
    sanitizeInternalNodeForWasm(params.sourceNode),
    params.sourceHandle ?? undefined,
    sanitizeInternalNodeForWasm(params.targetNode),
    params.targetHandle ?? undefined,
    params.connectionMode,
  ) as {
    position?: EdgePosition | null;
    diagnostic?: { id: string; message: string } | null;
  };
  if (res.diagnostic) {
    params.onError?.(res.diagnostic.id, res.diagnostic.message);
  }
  return res.position ?? null;
}

export function isEdgeVisible(params: {
  sourceNode: InternalNodeBase;
  targetNode: InternalNodeBase;
  width: number;
  height: number;
  transform: Transform;
}): boolean {
  return getWasm().isEdgeVisible(
    sanitizeInternalNodeForWasm(params.sourceNode),
    sanitizeInternalNodeForWasm(params.targetNode),
    params.width,
    params.height,
    params.transform,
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

function stripEdgeExtras(edge: Record<string, unknown>): Record<string, unknown> {
  const {
    data: _d,
    label: _l,
    labelStyle: _ls,
    labelBgStyle: _lbs,
    style: _s,
    domAttributes: _da,
    ...rest
  } = edge;
  return rest;
}

function hydrateEdges<EdgeType extends EdgeBase>(
  items: EdgeType[],
  extras: Map<string, Record<string, unknown>>,
): EdgeType[] {
  return items.map((item) => {
    const extra = extras.get(item.id);
    if (!extra) {
      return item;
    }
    const out: Record<string, unknown> = { ...item };
    for (const field of ['data', 'label', 'labelStyle', 'labelBgStyle', 'style', 'domAttributes'] as const) {
      if (field in extra) {
        out[field] = extra[field];
      }
    }
    return out as EdgeType;
  });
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

  const extras = new Map<string, Record<string, unknown>>();
  for (const e of edges) {
    extras.set(e.id, e as unknown as Record<string, unknown>);
  }
  extras.set(candidate.id, candidate as unknown as Record<string, unknown>);

  const res = getWasm().addEdge(
    stripEdgeExtras(candidate as unknown as Record<string, unknown>),
    edges.map((e) => stripEdgeExtras(e as unknown as Record<string, unknown>)),
  ) as {
    items: EdgeType[];
    diagnostic?: { id: string; message: string } | null;
    changed: boolean;
  };
  if (res.diagnostic) {
    options?.onError?.(res.diagnostic.id, res.diagnostic.message);
  }
  return res.changed ? hydrateEdges(res.items, extras) : edges;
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
  const extras = new Map<string, Record<string, unknown>>();
  for (const e of edges) {
    extras.set(e.id, e as unknown as Record<string, unknown>);
  }
  const oldExtra = oldEdge as unknown as Record<string, unknown>;
  const res = getWasm().reconnectEdge(
    stripEdgeExtras(oldExtra),
    newConnection,
    edges.map((e) => stripEdgeExtras(e as unknown as Record<string, unknown>)),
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
  if (!res.changed) {
    return edges;
  }
  const newId = customEdgeId ?? (shouldReplaceId ? getEdgeId(newConnection) : oldEdge.id);
  extras.set(newId, oldExtra);
  return hydrateEdges(res.items, extras);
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
    edges.map(sanitizeEdgeForWasm),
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
    return getWasm().getNodesBounds(concreteNodes.map(sanitizeNodeForWasm), params.nodeOrigin) as Rect;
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
  const byId = new Map(nodes.map((n) => [n.id, n]));
  const res = getWasm().getIncomers(
    node.id,
    nodes.map(sanitizeNodeForWasm),
    edges.map(sanitizeEdgeForWasm),
  ) as NodeType[];
  return res.map((n) => byId.get(n.id) ?? n);
}

export function getOutgoers<NodeType extends NodeBase = NodeBase, EdgeType extends EdgeBase = EdgeBase>(
  node: NodeType | { id: string },
  nodes: NodeType[],
  edges: EdgeType[],
): NodeType[] {
  const byId = new Map(nodes.map((n) => [n.id, n]));
  const res = getWasm().getOutgoers(
    node.id,
    nodes.map(sanitizeNodeForWasm),
    edges.map(sanitizeEdgeForWasm),
  ) as NodeType[];
  return res.map((n) => byId.get(n.id) ?? n);
}

export function getConnectedEdges<NodeType extends NodeBase = NodeBase, EdgeType extends EdgeBase = EdgeBase>(
  nodes: (NodeType | { id: string })[],
  edges: EdgeType[],
): EdgeType[] {
  const byId = new Map(edges.map((e) => [e.id, e]));
  const res = getWasm().getConnectedEdges(
    nodes.map((n) => n.id),
    edges.map(sanitizeEdgeForWasm),
  ) as EdgeType[];
  return res.map((e) => byId.get(e.id) ?? e);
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

  const raw = getWasm().getElementsToRemove(
    nodeIds,
    edgeIds,
    params.nodes.map(sanitizeNodeForWasm),
    params.edges.map(sanitizeEdgeForWasm),
  ) as { nodes: NodeType[]; edges: EdgeType[] };

  const nodeById = new Map(params.nodes.map((n) => [n.id, n]));
  const edgeById = new Map(params.edges.map((e) => [e.id, e]));
  const result = {
    nodes: raw.nodes.map((n) => nodeById.get(n.id) ?? n),
    edges: raw.edges.map((e) => edgeById.get(e.id) ?? e),
  };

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
