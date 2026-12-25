import { dimensionChange, handleParentExpand, positionChange } from '../changes';
import type {
  ConnectionLookup,
  CoordinateExtent,
  DimensionChange,
  EdgeBase,
  EdgeLookup,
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
import { getWasm } from '../wasm';
import { infiniteExtent } from './constants';
import { getDimensions, getHandleBounds } from './dom';
import {
  clampPosition,
  getNodeDimensions,
  isCoordinateExtent,
  nodeToRect,
} from './general';
import { getNodePositionWithOrigin } from './graph';
import { sanitizeInternalNodeForWasm, sanitizeNodeForWasm } from './wasm-sanitize';

type AdoptedInternalEntry = {
  id: string;
  positionAbsolute: XYPosition;
  z: number;
  isParent: boolean;
  rootParentIndex?: number;
  handleBounds?: NodeHandleBounds;
};

type AdoptedInternalsResult = {
  nodesInitialized: boolean;
  hasSelectedNodes: boolean;
  entries: AdoptedInternalEntry[];
  parentChildren: Record<string, string[]>;
};

type ComputedAbsolutePosition = {
  x: number;
  y: number;
  z: number;
  isParent: boolean;
  rootParentIndex?: number;
};

type ComputedAbsolutePositionsResult = {
  positions: Record<string, ComputedAbsolutePosition>;
  parentChildren: Record<string, string[]>;
};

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

function sanitizeExtentForWasm(extent: NodeBase['extent']): NodeBase['extent'] {
  if (
    Array.isArray(extent) &&
    extent[0]?.[0] === -Infinity &&
    extent[0]?.[1] === -Infinity &&
    extent[1]?.[0] === Infinity &&
    extent[1]?.[1] === Infinity
  ) {
    return undefined;
  }
  return extent ?? undefined;
}

function projectNodeForAdoption<NodeType extends NodeBase>(
  userNode: NodeType,
  defaults: Partial<NodeType>,
  measured: NodeBase['measured'],
): Record<string, unknown> {
  const effective = { ...defaults, ...userNode } as NodeType;
  const sanitized = sanitizeNodeForWasm(effective);
  const extent = sanitizeExtentForWasm(effective.extent);
  if (extent === undefined) {
    delete sanitized.extent;
  } else {
    sanitized.extent = extent;
  }
  if (measured !== undefined) {
    sanitized.measured = measured;
  } else {
    delete sanitized.measured;
  }
  return sanitized;
}

function projectInternalNodeForPositions<NodeType extends NodeBase>(
  node: InternalNodeBase<NodeType>,
): Record<string, unknown> {
  const sanitized = sanitizeInternalNodeForWasm(node);
  const extent = sanitizeExtentForWasm(node.extent);
  if (extent === undefined) {
    delete sanitized.extent;
  } else {
    sanitized.extent = extent;
  }
  sanitized.measured = node.measured ?? {};
  const internals = (sanitized.internals ?? {}) as Record<string, unknown>;
  if (node.internals.rootParentIndex !== undefined) {
    internals.rootParentIndex = node.internals.rootParentIndex;
  }
  sanitized.internals = internals;
  return sanitized;
}

function rebuildParentLookup<NodeType extends NodeBase>(
  nodeLookup: NodeLookup<InternalNodeBase<NodeType>>,
  parentLookup: ParentLookup<InternalNodeBase<NodeType>>,
  parentChildren: Record<string, string[]>,
): void {
  for (const [parentId, childIds] of Object.entries(parentChildren)) {
    const childMap = new Map<string, InternalNodeBase<NodeType>>();
    for (const childId of childIds) {
      const childNode = nodeLookup.get(childId);
      if (childNode) {
        childMap.set(childId, childNode);
      }
    }
    if (childMap.size > 0) {
      parentLookup.set(parentId, childMap);
    }
  }
}

export function updateAbsolutePositions<NodeType extends NodeBase>(
  nodeLookup: NodeLookup<InternalNodeBase<NodeType>>,
  parentLookup: ParentLookup<InternalNodeBase<NodeType>>,
  options?: UpdateNodesOptions<NodeType>,
): void {
  const _options = mergeObjects(defaultOptions, options);
  const wasmNodes = Array.from(nodeLookup.values(), projectInternalNodeForPositions);
  const result = getWasm().computeAbsolutePositions(wasmNodes, {
    nodeOrigin: _options.nodeOrigin,
    nodeExtent: _options.nodeExtent,
    elevateNodesOnSelect: _options.elevateNodesOnSelect,
    zIndexMode: _options.zIndexMode,
  }) as ComputedAbsolutePositionsResult;

  for (const [id, pos] of Object.entries(result.positions)) {
    const node = nodeLookup.get(id);
    if (!node) {
      continue;
    }

    const posChanged =
      node.internals.positionAbsolute.x !== pos.x || node.internals.positionAbsolute.y !== pos.y;
    const metaChanged =
      node.internals.z !== pos.z ||
      node.internals.isParent !== pos.isParent ||
      node.internals.rootParentIndex !== pos.rootParentIndex;

    if (node.parentId) {
      if (posChanged || metaChanged) {
        const nextInternals = {
          ...node.internals,
          positionAbsolute: posChanged ? { x: pos.x, y: pos.y } : node.internals.positionAbsolute,
          z: pos.z,
          isParent: pos.isParent,
        };
        if (pos.rootParentIndex !== undefined) {
          nextInternals.rootParentIndex = pos.rootParentIndex;
        } else {
          delete nextInternals.rootParentIndex;
        }
        nodeLookup.set(id, { ...node, internals: nextInternals });
      }
    } else {
      if (posChanged) {
        node.internals.positionAbsolute = { x: pos.x, y: pos.y };
      }
      if (node.internals.isParent !== pos.isParent) {
        nodeLookup.set(id, {
          ...node,
          internals: {
            ...node.internals,
            isParent: pos.isParent,
          },
        });
      }
    }
  }

  parentLookup.clear();
  rebuildParentLookup(nodeLookup, parentLookup, result.parentChildren);
}

export function adoptUserNodes<NodeType extends NodeBase>(
  nodes: NodeType[],
  nodeLookup: NodeLookup<InternalNodeBase<NodeType>>,
  parentLookup: ParentLookup<InternalNodeBase<NodeType>>,
  options: UpdateNodesOptions<NodeType> = {},
): { nodesInitialized: boolean; hasSelectedNodes: boolean; updatedNodes: Set<string> } {
  const _options = mergeObjects(adoptUserNodesDefaultOptions, options);
  const tmpLookup = new Map(nodeLookup) as Map<string, UserInternalNode<NodeType>>;
  const updatedNodes = new Set<string>();

  const wasmNodes = nodes.map((userNode) => {
    const existing = tmpLookup.get(userNode.id);
    const isUnchangedRef =
      _options.checkEquality && existing !== undefined && userNode === existing.internals.userNode;
    return projectNodeForAdoption(
      userNode,
      _options.defaults,
      isUnchangedRef ? existing.measured : userNode.measured,
    );
  });

  const result = getWasm().computeAdoptedInternals(wasmNodes, {
    nodeOrigin: _options.nodeOrigin,
    nodeExtent: _options.nodeExtent,
    elevateNodesOnSelect: _options.elevateNodesOnSelect,
    zIndexMode: _options.zIndexMode,
  }) as AdoptedInternalsResult;

  const entryById = new Map<string, AdoptedInternalEntry>();
  for (const entry of result.entries) {
    entryById.set(entry.id, entry);
  }

  nodeLookup.clear();
  parentLookup.clear();

  for (const userNode of nodes) {
    const entry = entryById.get(userNode.id);
    if (!entry) {
      continue;
    }

    const existing = tmpLookup.get(userNode.id);
    const isUnchangedRef =
      _options.checkEquality && existing !== undefined && userNode === existing.internals.userNode;

    if (isUnchangedRef) {
      const prevAbs = existing.internals.positionAbsolute;
      const internalsUnchanged =
        prevAbs.x === entry.positionAbsolute.x &&
        prevAbs.y === entry.positionAbsolute.y &&
        existing.internals.z === entry.z &&
        existing.internals.isParent === entry.isParent &&
        existing.internals.rootParentIndex === entry.rootParentIndex;

      if (internalsUnchanged) {
        nodeLookup.set(userNode.id, existing);
      } else {
        const nextInternals = {
          ...existing.internals,
          positionAbsolute: entry.positionAbsolute,
          z: entry.z,
          isParent: entry.isParent,
        };
        if (entry.rootParentIndex !== undefined) {
          nextInternals.rootParentIndex = entry.rootParentIndex;
        } else {
          delete nextInternals.rootParentIndex;
        }
        nodeLookup.set(userNode.id, {
          ...existing,
          internals: nextInternals,
        } as UserInternalNode<NodeType>);
        updatedNodes.add(userNode.id);
      }
      continue;
    }

    const handleBounds = userNode.handles
      ? entry.handleBounds
      : !userNode.measured
        ? undefined
        : existing?.internals.handleBounds;

    const internals = {
      positionAbsolute: entry.positionAbsolute,
      handleBounds,
      z: entry.z,
      userNode,
      isParent: entry.isParent,
      ...(entry.rootParentIndex !== undefined ? { rootParentIndex: entry.rootParentIndex } : {}),
    };

    const internalNode = {
      ..._options.defaults,
      ...userNode,
      measured: {
        width: userNode.measured?.width,
        height: userNode.measured?.height,
      },
      internals,
    } as unknown as UserInternalNode<NodeType>;

    nodeLookup.set(userNode.id, internalNode);
    updatedNodes.add(userNode.id);
  }

  for (const id of tmpLookup.keys()) {
    if (!nodeLookup.has(id)) {
      updatedNodes.add(id);
    }
  }

  rebuildParentLookup(nodeLookup, parentLookup, result.parentChildren);

  return {
    nodesInitialized: result.nodesInitialized,
    hasSelectedNodes: result.hasSelectedNodes,
    updatedNodes,
  };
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
    const childOptions = mergeObjects(defaultOptions, { nodeOrigin, nodeExtent, zIndexMode });
    const wasmNodes = Array.from(nodeLookup.values(), projectInternalNodeForPositions);
    const result = getWasm().computeAbsolutePositions(wasmNodes, {
      nodeOrigin: childOptions.nodeOrigin,
      nodeExtent: childOptions.nodeExtent,
      elevateNodesOnSelect: childOptions.elevateNodesOnSelect,
      zIndexMode: childOptions.zIndexMode,
    }) as ComputedAbsolutePositionsResult;

    for (const [id, pos] of Object.entries(result.positions)) {
      const node = nodeLookup.get(id);
      if (!node || !node.parentId) {
        continue;
      }
      const posChanged =
        node.internals.positionAbsolute.x !== pos.x || node.internals.positionAbsolute.y !== pos.y;
      const metaChanged =
        node.internals.z !== pos.z || node.internals.isParent !== pos.isParent;
      if (posChanged || metaChanged) {
        updateNode({
          ...node,
          internals: {
            ...node.internals,
            positionAbsolute: posChanged ? { x: pos.x, y: pos.y } : node.internals.positionAbsolute,
            z: pos.z,
            isParent: pos.isParent,
          },
        });
      }
    }
    rebuildParentLookup(nodeLookup, parentLookup, result.parentChildren);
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
