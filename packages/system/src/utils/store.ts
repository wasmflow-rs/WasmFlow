import { dimensionChange, handleParentExpand, positionChange } from '../changes';
import type {
  ConnectionLookup,
  CoordinateExtent,
  DimensionChange,
  EdgeBase,
  EdgeLookup,
  HandleBounds,
  InternalNodeBase,
  InternalNodeUpdate,
  NodeBase,
  NodeConnection,
  NodeHandleBounds,
  NodeLookup,
  NodeOrigin,
  PanZoomInstance,
  ParentExpandChild,
  ParentLookup,
  PositionChange,
  Transform,
  XYPosition,
  ZIndexMode,
} from '../types';
import { infiniteExtent } from './constants';
import { getDimensions, getHandleBounds } from './dom';
import {
  clampPosition,
  clampPositionToParent,
  getNodeDimensions,
  isCoordinateExtent,
  isNumeric,
  nodeToRect,
} from './general';
import { getNodePositionWithOrigin } from './graph';

const SELECTED_NODE_Z = 1000;
const ROOT_PARENT_Z_INCREMENT = 10;

type UserInternalNode<NodeType extends NodeBase = NodeBase> = InternalNodeBase<NodeType> & {
  internals: InternalNodeBase<NodeType>['internals'] & {
    userNode: NodeType;
  };
};

type UpdateNodesOptions<NodeType extends NodeBase = NodeBase> = {
  nodeOrigin?: NodeOrigin;
  nodeExtent?: CoordinateExtent;
  elevateNodesOnSelect?: boolean;
  defaults?: Partial<NodeType>;
  zIndexMode?: ZIndexMode;
  checkEquality?: boolean;
};

const defaultOptions = {
  nodeOrigin: [0, 0] as NodeOrigin,
  nodeExtent: infiniteExtent,
  elevateNodesOnSelect: true,
  zIndexMode: 'basic' as ZIndexMode,
  defaults: {},
};

const adoptUserNodesDefaultOptions = {
  ...defaultOptions,
  checkEquality: true,
};

function mergeObjects<T extends Record<string, unknown>>(base: T, incoming?: Partial<T>): T {
  const result = { ...base };
  for (const key in incoming) {
    if (incoming[key] !== undefined) {
      result[key] = (incoming as T)[key]!;
    }
  }
  return result;
}

export function isManualZIndexMode(zIndexMode?: ZIndexMode): boolean {
  return zIndexMode === 'manual';
}

function getPositionAbsolute(
  node: NodeBase,
  nodeOrigin?: NodeOrigin,
  nodeExtent: CoordinateExtent = infiniteExtent,
): XYPosition {
  const positionWithOrigin = getNodePositionWithOrigin(node, nodeOrigin);
  const extent = isCoordinateExtent(node.extent) ? node.extent : nodeExtent;
  return clampPosition(positionWithOrigin, extent, getNodeDimensions(node));
}

function calculateZ(node: NodeBase, selectedNodeZ: number, zIndexMode: ZIndexMode): number {
  const zIndex = isNumeric(node.zIndex) ? node.zIndex : 0;
  if (isManualZIndexMode(zIndexMode)) {
    return zIndex;
  }
  return zIndex + (node.selected ? selectedNodeZ : 0);
}

function calculateChildXYZ<NodeType extends NodeBase>(
  childNode: InternalNodeBase<NodeType>,
  parentNode: InternalNodeBase<NodeType>,
  nodeOrigin: NodeOrigin,
  nodeExtent: CoordinateExtent,
  selectedNodeZ: number,
  zIndexMode: ZIndexMode,
) {
  const { x: parentX, y: parentY } = parentNode.internals.positionAbsolute;
  const childDimensions = getNodeDimensions(childNode);
  const positionWithOrigin = getNodePositionWithOrigin(childNode, nodeOrigin);
  const clampedPosition = isCoordinateExtent(childNode.extent)
    ? clampPosition(positionWithOrigin, childNode.extent, childDimensions)
    : positionWithOrigin;

  let absolutePosition = clampPosition(
    { x: parentX + clampedPosition.x, y: parentY + clampedPosition.y },
    nodeExtent,
    childDimensions,
  );

  if (childNode.extent === 'parent') {
    absolutePosition = clampPositionToParent(absolutePosition, childDimensions, parentNode);
  }

  const childZ = calculateZ(childNode, selectedNodeZ, zIndexMode);
  const parentZ = parentNode.internals.z ?? 0;

  return {
    x: absolutePosition.x,
    y: absolutePosition.y,
    z: parentZ >= childZ ? parentZ + 1 : childZ,
  };
}

function updateParentLookup<NodeType extends NodeBase>(
  node: InternalNodeBase<NodeType>,
  parentLookup: ParentLookup<InternalNodeBase<NodeType>>,
  parentNode: InternalNodeBase<NodeType>,
  updateNode: (node: InternalNodeBase<NodeType>) => void,
) {
  if (!node.parentId) {
    return;
  }

  const childNodes = parentLookup.get(node.parentId);
  if (childNodes) {
    childNodes.set(node.id, node);
  } else {
    parentLookup.set(node.parentId, new Map([[node.id, node]]));
  }

  if (!parentNode.internals.isParent) {
    updateNode({
      ...parentNode,
      internals: {
        ...parentNode.internals,
        isParent: true,
      },
    });
  }
}

function updateChildXYZ<NodeType extends NodeBase>(
  node: InternalNodeBase<NodeType>,
  parentNode: InternalNodeBase<NodeType>,
  context: {
    options: Required<UpdateNodesOptions<NodeType>>;
    updateNode: (node: InternalNodeBase<NodeType>) => void;
  },
) {
  const { elevateNodesOnSelect, nodeOrigin, nodeExtent, zIndexMode } = context.options;
  const selectedNodeZ = elevateNodesOnSelect && !isManualZIndexMode(zIndexMode) ? SELECTED_NODE_Z : 0;
  const { x, y, z } = calculateChildXYZ(node, parentNode, nodeOrigin, nodeExtent, selectedNodeZ, zIndexMode);
  const { positionAbsolute } = node.internals;
  const positionChanged = x !== positionAbsolute.x || y !== positionAbsolute.y;

  if (positionChanged || z !== node.internals.z) {
    const newNode = {
      ...node,
      internals: {
        ...node.internals,
        positionAbsolute: positionChanged ? { x, y } : positionAbsolute,
        z,
      },
    };
    context.updateNode(newNode);
    return newNode;
  }
  return node;
}

function updateChildNode<NodeType extends NodeBase>(
  node: InternalNodeBase<NodeType>,
  nodeLookup: NodeLookup<InternalNodeBase<NodeType>>,
  parentLookup: ParentLookup<InternalNodeBase<NodeType>>,
  options: UpdateNodesOptions<NodeType>,
  rootParentIndex?: { i: number },
  updateNode: (node: InternalNodeBase<NodeType>) => void = (n) => {
    nodeLookup.set(n.id, n);
  },
) {
  const mergedOptions = mergeObjects(adoptUserNodesDefaultOptions, options) as Required<UpdateNodesOptions<NodeType>>;
  const { zIndexMode } = mergedOptions;
  const parentId = node.parentId!;
  const parentNode = nodeLookup.get(parentId);

  if (!parentNode) {
    console.warn(`Parent node ${parentId} not found.`);
    return;
  }

  if (
    rootParentIndex &&
    !parentNode.parentId &&
    parentNode.internals.rootParentIndex === undefined &&
    zIndexMode === 'auto'
  ) {
    parentNode.internals.rootParentIndex = ++rootParentIndex.i;
    parentNode.internals.z = parentNode.internals.z + rootParentIndex.i * ROOT_PARENT_Z_INCREMENT;
  }

  if (rootParentIndex && parentNode.internals.rootParentIndex !== undefined) {
    rootParentIndex.i = parentNode.internals.rootParentIndex;
  }

  const updatedNode = updateChildXYZ(node, parentNode, { options: mergedOptions, updateNode });
  updateParentLookup(updatedNode, parentLookup, parentNode, updateNode);
}

export function updateAbsolutePositions<NodeType extends NodeBase>(
  nodeLookup: NodeLookup<InternalNodeBase<NodeType>>,
  parentLookup: ParentLookup<InternalNodeBase<NodeType>>,
  options?: UpdateNodesOptions<NodeType>,
): void {
  const _options = mergeObjects(defaultOptions, options);
  for (const node of nodeLookup.values()) {
    if (node.parentId) {
      updateChildNode(node, nodeLookup, parentLookup, _options);
    } else {
      node.internals.positionAbsolute = getPositionAbsolute(node, _options.nodeOrigin, _options.nodeExtent);
    }
  }
}

function parseHandles(userNode: NodeBase, internalNode?: InternalNodeBase): NodeHandleBounds | undefined {
  if (!userNode.handles) {
    return !userNode.measured ? undefined : internalNode?.internals.handleBounds;
  }

  const source: HandleBounds[] = [];
  const target: HandleBounds[] = [];

  for (const handle of userNode.handles) {
    const handleBounds: HandleBounds = {
      id: handle.id,
      width: handle.width ?? 1,
      height: handle.height ?? 1,
      nodeId: userNode.id,
      x: handle.x,
      y: handle.y,
      position: handle.position,
      type: handle.type,
    };
    if (handle.type === 'source') {
      source.push(handleBounds);
    } else if (handle.type === 'target') {
      target.push(handleBounds);
    }
  }

  return { source, target };
}

type SubflowContext<NodeType extends NodeBase> = {
  nodeLookup: NodeLookup<InternalNodeBase<NodeType>>;
  parentLookup: ParentLookup<InternalNodeBase<NodeType>>;
  options: UpdateNodesOptions<NodeType>;
  rootParentIndex: { i: number };
  processedNodes: Set<string>;
  deferredChildNodes: Map<string, InternalNodeBase<NodeType>[]>;
  updateNode: (node: InternalNodeBase<NodeType>) => void;
};

function resolveSubflowsForNode<NodeType extends NodeBase>(
  node: InternalNodeBase<NodeType>,
  context: SubflowContext<NodeType>,
) {
  const { nodeLookup, parentLookup, options, rootParentIndex, processedNodes, deferredChildNodes, updateNode } =
    context;

  if (node.parentId && !processedNodes.has(node.parentId)) {
    const children = deferredChildNodes.get(node.parentId) ?? [];
    children.push(node);
    deferredChildNodes.set(node.parentId, children);
    return;
  }

  if (node.parentId) {
    updateChildNode(node, nodeLookup, parentLookup, options, rootParentIndex, updateNode);
  }

  processedNodes.add(node.id);

  const children = deferredChildNodes.get(node.id);
  if (children) {
    deferredChildNodes.delete(node.id);
    children.forEach((child) => resolveSubflowsForNode(child, context));
  }
}

export function adoptUserNodes<NodeType extends NodeBase>(
  nodes: NodeType[],
  nodeLookup: NodeLookup<InternalNodeBase<NodeType>>,
  parentLookup: ParentLookup<InternalNodeBase<NodeType>>,
  options: UpdateNodesOptions<NodeType> = {},
): { nodesInitialized: boolean; hasSelectedNodes: boolean; updatedNodes: Set<string> } {
  const _options = mergeObjects(adoptUserNodesDefaultOptions, options);
  const rootParentIndex = { i: 0 };
  const tmpLookup = new Map(nodeLookup) as Map<string, UserInternalNode<NodeType>>;
  const hasSubflows = Boolean(options.defaults?.parentId) || nodes.some((node) => Boolean(node.parentId));
  const selectedNodeZ =
    _options.elevateNodesOnSelect && !isManualZIndexMode(_options.zIndexMode) ? SELECTED_NODE_Z : 0;
  const processedNodes = new Set<string>();
  const deferredChildNodes = new Map<string, InternalNodeBase<NodeType>[]>();
  let nodesInitialized = nodes.length > 0;
  let hasSelectedNodes = false;
  const updatedNodes = new Set<string>();

  function updateNode(node: InternalNodeBase<NodeType>) {
    if (updatedNodes.has(node.id)) {
      const existing = nodeLookup.get(node.id);
      if (existing) {
        Object.assign(existing, node);
      }
    } else {
      updatedNodes.add(node.id);
      nodeLookup.set(node.id, node);
    }
  }

  nodeLookup.clear();
  parentLookup.clear();

  const subflowContext: SubflowContext<NodeType> = {
    nodeLookup,
    parentLookup,
    options,
    rootParentIndex,
    processedNodes,
    deferredChildNodes,
    updateNode,
  };

  for (const userNode of nodes) {
    let internalNode = tmpLookup.get(userNode.id);

    if (_options.checkEquality && userNode === internalNode?.internals.userNode) {
      nodeLookup.set(userNode.id, internalNode);
    } else {
      internalNode = {
        ..._options.defaults,
        ...userNode,
        measured: {
          width: userNode.measured?.width,
          height: userNode.measured?.height,
        },
        internals: {
          positionAbsolute: getPositionAbsolute(userNode, _options.nodeOrigin, _options.nodeExtent),
          handleBounds: parseHandles(userNode, internalNode),
          z: calculateZ(userNode, selectedNodeZ, _options.zIndexMode),
          userNode,
          isParent: false,
        },
      } as unknown as UserInternalNode<NodeType>;

      updateNode(internalNode);
    }

    if (
      (internalNode.measured === undefined ||
        internalNode.measured.width === undefined ||
        internalNode.measured.height === undefined) &&
      !internalNode.hidden
    ) {
      nodesInitialized = false;
    }

    if (hasSubflows) {
      resolveSubflowsForNode(internalNode, subflowContext);
    }

    hasSelectedNodes ||= userNode.selected ?? false;
  }

  for (const id of tmpLookup.keys()) {
    const node = nodeLookup.get(id);
    if (!node) {
      updatedNodes.add(id);
    } else if (node.internals.isParent && !parentLookup.has(id)) {
      updateNode({ ...node, internals: { ...node.internals, isParent: false } });
    }
  }

  return { nodesInitialized, hasSelectedNodes, updatedNodes };
}

export const handleExpandParent = handleParentExpand;

export function updateNodeInternals<NodeType extends InternalNodeBase>(
  updates: Map<string, InternalNodeUpdate>,
  nodeLookup: NodeLookup<NodeType>,
  parentLookup: ParentLookup<NodeType>,
  domNode: HTMLElement | null,
  nodeOrigin?: NodeOrigin,
  nodeExtent?: CoordinateExtent,
  zIndexMode?: ZIndexMode,
): { changes: (DimensionChange | PositionChange)[]; updatedInternals: boolean; updatedNodes: Set<string> } {
  const updatedNodes = new Set<string>();
  const updateNode = (node: NodeType) => {
    nodeLookup.set(node.id, node);
    updatedNodes.add(node.id);
  };
  const viewportNode =
    domNode?.querySelector('.wasm-flow__viewport') ?? domNode?.querySelector('.xyflow__viewport');
  let updatedInternals = false;

  if (!viewportNode) {
    return { changes: [], updatedInternals, updatedNodes };
  }

  const changes: (DimensionChange | PositionChange)[] = [];
  const style = window.getComputedStyle(viewportNode);
  const { m22: zoom } = new window.DOMMatrixReadOnly(style.transform);
  const parentExpandChildren: ParentExpandChild[] = [];
  const expandParentIds: string[] = [];

  for (const update of updates.values()) {
    const node = nodeLookup.get(update.id);
    if (!node) {
      continue;
    }

    if (node.hidden) {
      updateNode({
        ...node,
        internals: {
          ...node.internals,
          handleBounds: undefined,
        },
      });
      updatedInternals = true;
      continue;
    }

    const dimensions = getDimensions(update.nodeElement);
    const dimensionChanged = node.measured.width !== dimensions.width || node.measured.height !== dimensions.height;
    const doUpdate = Boolean(
      dimensions.width && dimensions.height && (dimensionChanged || !node.internals.handleBounds || update.force),
    );

    if (doUpdate) {
      const nodeBounds = update.nodeElement.getBoundingClientRect();
      const measuredNode = { ...node, measured: dimensions };

      const newNode = {
        ...measuredNode,
        internals: {
          ...node.internals,
          positionAbsolute: node.parentId
            ? node.internals.positionAbsolute
            : getPositionAbsolute(measuredNode, nodeOrigin, nodeExtent),
          handleBounds: {
            source: getHandleBounds('source', update.nodeElement, nodeBounds, zoom, node.id),
            target: getHandleBounds('target', update.nodeElement, nodeBounds, zoom, node.id),
          },
        },
      };

      updateNode(newNode);
      updatedInternals = true;

      if (dimensionChanged) {
        changes.push(dimensionChange(node.id, dimensions));

        if (node.expandParent && node.parentId) {
          expandParentIds.push(node.id);
        }
      }
    }
  }

  if (updatedInternals) {
    const childOptions = { nodeOrigin, nodeExtent, zIndexMode };
    for (const childNodes of parentLookup.values()) {
      for (const childId of childNodes.keys()) {
        const childNode = nodeLookup.get(childId);
        if (childNode) {
          updateChildNode(childNode, nodeLookup, parentLookup, childOptions, undefined, (n) =>
            updateNode(n as NodeType),
          );
        }
      }
    }
  }

  for (const id of expandParentIds) {
    const node = nodeLookup.get(id)!;
    parentExpandChildren.push({ id, parentId: node.parentId!, rect: nodeToRect(node, nodeOrigin) });
  }

  if (parentExpandChildren.length > 0) {
    const parentExpandChanges = handleParentExpand(
      parentExpandChildren,
      nodeLookup,
      parentLookup,
      nodeOrigin,
    );
    changes.push(...parentExpandChanges);
  }

  return { changes, updatedInternals, updatedNodes };
}

export async function panBy({
  delta,
  panZoom,
  transform,
  translateExtent,
  width,
  height,
}: {
  delta: XYPosition;
  panZoom: PanZoomInstance | null;
  transform: Transform;
  translateExtent: CoordinateExtent;
  width: number;
  height: number;
}): Promise<boolean> {
  if (!panZoom || (!delta.x && !delta.y)) {
    return false;
  }

  const nextViewport = await panZoom.setViewportConstrained(
    {
      x: transform[0] + delta.x,
      y: transform[1] + delta.y,
      zoom: transform[2],
    },
    [
      [0, 0],
      [width, height],
    ],
    translateExtent,
  );

  return (
    Boolean(nextViewport) &&
    (nextViewport!.x !== transform[0] || nextViewport!.y !== transform[1] || nextViewport!.k !== transform[2])
  );
}

function addConnectionToLookup(
  type: 'source' | 'target',
  connection: NodeConnection,
  connectionKey: string,
  connectionLookup: ConnectionLookup,
  nodeId: string,
  handleId: string | null,
  updatedConnectionKeys: Set<string>,
) {
  let key = nodeId;
  let nodeMap = connectionLookup.get(key);
  if (!nodeMap || !updatedConnectionKeys.has(key)) {
    nodeMap = new Map(nodeMap);
    updatedConnectionKeys.add(key);
    connectionLookup.set(key, nodeMap);
  }
  nodeMap.set(connectionKey, connection);

  key = `${nodeId}-${type}`;
  let typeMap = connectionLookup.get(key);
  if (!typeMap || !updatedConnectionKeys.has(key)) {
    typeMap = new Map(typeMap);
    updatedConnectionKeys.add(key);
    connectionLookup.set(key, typeMap);
  }
  typeMap.set(connectionKey, connection);

  if (handleId) {
    key = `${nodeId}-${type}-${handleId}`;
    let handleMap = connectionLookup.get(key);
    if (!handleMap || !updatedConnectionKeys.has(key)) {
      handleMap = new Map(handleMap);
      updatedConnectionKeys.add(key);
      connectionLookup.set(key, handleMap);
    }
    handleMap.set(connectionKey, connection);
  }
}

function removeConnectionFromLookup(
  type: 'source' | 'target',
  connectionKey: string,
  connectionLookup: ConnectionLookup,
  nodeId: string,
  handleId: string | null,
  updatedConnectionKeys: Set<string>,
) {
  const keys = [nodeId, `${nodeId}-${type}`];
  if (handleId) {
    keys.push(`${nodeId}-${type}-${handleId}`);
  }

  for (const key of keys) {
    let map = connectionLookup.get(key);
    if (!map) {
      continue;
    }
    if (!updatedConnectionKeys.has(key)) {
      map = new Map(map);
      connectionLookup.set(key, map);
      updatedConnectionKeys.add(key);
    }
    map.delete(connectionKey);
    if (map.size === 0) {
      connectionLookup.delete(key);
    }
  }
}

function syncEdgeConnections(
  connectionLookup: ConnectionLookup,
  edge: EdgeBase,
  action: 'add' | 'remove',
  updatedConnectionKeys: Set<string>,
) {
  const { source: sourceNode, target: targetNode, sourceHandle = null, targetHandle = null } = edge;
  const connection: NodeConnection = { edgeId: edge.id, source: sourceNode, target: targetNode, sourceHandle, targetHandle };
  const sourceKey = `${sourceNode}-${sourceHandle}--${targetNode}-${targetHandle}`;
  const targetKey = `${targetNode}-${targetHandle}--${sourceNode}-${sourceHandle}`;

  if (action === 'add') {
    addConnectionToLookup('source', connection, targetKey, connectionLookup, sourceNode, sourceHandle, updatedConnectionKeys);
    addConnectionToLookup('target', connection, sourceKey, connectionLookup, targetNode, targetHandle, updatedConnectionKeys);
  } else {
    removeConnectionFromLookup('source', targetKey, connectionLookup, sourceNode, sourceHandle, updatedConnectionKeys);
    removeConnectionFromLookup('target', sourceKey, connectionLookup, targetNode, targetHandle, updatedConnectionKeys);
  }
}

/**
 * Snapshot-preserving connection lookup update matching upstream `@xyflow/system`'s `updateConnectionLookup`.
 * Preserves `Map` reference identity for unaffected keys so memoized subscribers skip unnecessary work.
 */
export function updateConnectionLookup(
  connectionLookup: ConnectionLookup,
  edgeLookup: EdgeLookup,
  edges: EdgeBase[],
): { updatedEdges: Set<string> } {
  const tmpLookup = new Map(edgeLookup);
  const updatedEdges = new Set<string>();
  const updatedConnectionKeys = new Set<string>();
  const connectionsToAdd: EdgeBase[] = [];

  edgeLookup.clear();

  for (const edge of edges) {
    const existing = tmpLookup.get(edge.id);

    if (existing === edge) {
      edgeLookup.set(edge.id, edge);
      continue;
    }

    if (
      !existing ||
      existing.source !== edge.source ||
      existing.target !== edge.target ||
      existing.sourceHandle != edge.sourceHandle ||
      existing.targetHandle != edge.targetHandle
    ) {
      if (existing) {
        syncEdgeConnections(connectionLookup, existing, 'remove', updatedConnectionKeys);
      }
      connectionsToAdd.push(edge);
    }

    edgeLookup.set(edge.id, edge);
    updatedEdges.add(edge.id);
  }

  for (const edge of tmpLookup.values()) {
    if (!edgeLookup.has(edge.id)) {
      syncEdgeConnections(connectionLookup, edge, 'remove', updatedConnectionKeys);
      updatedEdges.add(edge.id);
    }
  }

  for (const edge of connectionsToAdd) {
    syncEdgeConnections(connectionLookup, edge, 'add', updatedConnectionKeys);
  }

  return { updatedEdges };
}
