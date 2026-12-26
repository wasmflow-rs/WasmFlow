import {
  addChange,
  dataChange,
  getNodesBounds as getNodesBoundsSystem,
  pointToRendererPoint,
  positionChange,
  removeChange,
  rendererPointToPoint,
  replaceChange,
  updateChange,
  type FitBoundsOptions,
  type HandleType,
  type NodeConnection,
  type Rect,
  type SetCenterOptions,
  type Viewport,
  type ViewportHelperFunctionOptions,
  type XYPosition,
} from '@wasmflow-rs/system';

import { useSvelteFlowStore } from '../store/index.js';
import type { Edge, EdgeChangeFor, FitViewOptions, InternalNode, Node, NodeChangeFor } from '../types/index.js';
import { isEdge, isNode, toEngineNode } from '../utils/index.js';

function isRectObject(value: unknown): value is Rect {
  return (
    Boolean(value) &&
    typeof value === 'object' &&
    'x' in (value as object) &&
    'y' in (value as object) &&
    'width' in (value as object) &&
    'height' in (value as object)
  );
}

export function useSvelteFlow<NodeType extends Node = Node, EdgeType extends Edge = Edge>() {
  const store = useSvelteFlowStore<NodeType, EdgeType>();

  const getInternalNode = (id: string): InternalNode<NodeType> | undefined => store.nodeLookup.get(id);

  function getNodeRect(nodeOrRect: NodeType | { id: string } | Rect): Rect | null {
    if (isRectObject(nodeOrRect)) return nodeOrRect;
    const internal = store.nodeLookup.get(nodeOrRect.id);
    if (!internal) return null;
    return {
      x: internal.internals.positionAbsolute.x,
      y: internal.internals.positionAbsolute.y,
      width: internal.measured?.width ?? internal.width ?? 0,
      height: internal.measured?.height ?? internal.height ?? 0,
    };
  }

  function updateNode(
    id: string,
    nodeUpdate: Partial<NodeType> | ((node: NodeType) => Partial<NodeType>),
    options: { replace: boolean } = { replace: false },
  ) {
    const node = store.nodeLookup.get(id)?.internals.userNode;
    if (!node) return;
    const nextNode = typeof nodeUpdate === 'function' ? nodeUpdate(node) : nodeUpdate;
    const changes: NodeChangeFor<NodeType>[] = [];
    if (options.replace && isNode<NodeType>(nextNode)) {
      changes.push(replaceChange(nextNode as never) as NodeChangeFor<NodeType>);
    } else {
      const { position, data, ...rest } = nextNode;
      if (position && (position.x !== node.position.x || position.y !== node.position.y)) {
        changes.push(positionChange(id, position) as NodeChangeFor<NodeType>);
      }
      if (data && data !== node.data) {
        changes.push(dataChange(id, data, true) as NodeChangeFor<NodeType>);
      }
      if (Object.keys(rest).length > 0) {
        changes.push(updateChange(id, rest as never) as NodeChangeFor<NodeType>);
      }
    }
    store.queueNodeChanges(changes);
  }

  function updateEdge(
    id: string,
    edgeUpdate: Partial<EdgeType> | ((edge: EdgeType) => Partial<EdgeType>),
    options: { replace: boolean } = { replace: false },
  ) {
    const edge = store.edgeLookup.get(id);
    if (!edge) return;
    const nextEdge = typeof edgeUpdate === 'function' ? edgeUpdate(edge) : edgeUpdate;
    const changes: EdgeChangeFor<EdgeType>[] = [];
    if (options.replace && isEdge<EdgeType>(nextEdge)) {
      changes.push(replaceChange(nextEdge as never) as EdgeChangeFor<EdgeType>);
    } else {
      const { data, ...rest } = nextEdge;
      if (data && data !== edge.data) {
        changes.push(dataChange(id, data, true) as EdgeChangeFor<EdgeType>);
      }
      if (Object.keys(rest).length > 0) {
        changes.push(updateChange(id, rest as never) as EdgeChangeFor<EdgeType>);
      }
    }
    store.queueEdgeChanges(changes);
  }

  return {
    zoomIn: (options?: ViewportHelperFunctionOptions) => store.zoomIn(options),
    zoomOut: (options?: ViewportHelperFunctionOptions) => store.zoomOut(options),
    getInternalNode,
    getNode: (id: string) => getInternalNode(id)?.internals.userNode,
    getNodes: (ids?: string[]): NodeType[] =>
      ids === undefined
        ? store.nodes
        : ids.map((id) => store.nodeLookup.get(id)?.internals.userNode).filter((n): n is NodeType => Boolean(n)),
    getEdge: (id: string) => store.edgeLookup.get(id),
    getEdges: (ids?: string[]): EdgeType[] =>
      ids === undefined
        ? store.edges
        : ids.map((id) => store.edgeLookup.get(id)).filter((e): e is EdgeType => Boolean(e)),
    setZoom: (zoomLevel: number, options?: ViewportHelperFunctionOptions) => store.setZoom(zoomLevel, options),
    getZoom: () => store.viewport.zoom,
    setViewport: (nextViewport: Viewport, options?: ViewportHelperFunctionOptions) =>
      store.setViewport(nextViewport, options),
    getViewport: () => ({ x: store.viewport.x, y: store.viewport.y, zoom: store.viewport.zoom }),
    setCenter: (x: number, y: number, options?: SetCenterOptions) => store.setCenter(x, y, options),
    fitView: (options?: FitViewOptions<NodeType>) => store.fitView(options),
    fitBounds: (bounds: Rect, options?: FitBoundsOptions) => store.fitBounds(bounds, options),
    getIntersectingNodes: (
      nodeOrRect: NodeType | { id: string } | Rect,
      partially = true,
      nodesToIntersect?: NodeType[],
    ): NodeType[] => {
      const area = getNodeRect(nodeOrRect);
      if (!area) return [];
      const excludeId = isRectObject(nodeOrRect) ? null : nodeOrRect.id;
      const ids = new Set(store.engine.getIntersectingNodeIds(area, partially, excludeId) as string[]);
      const source = nodesToIntersect ?? store.nodes;
      return source.filter((n) => ids.has(n.id));
    },
    isNodeIntersecting: (
      nodeOrRect: NodeType | { id: string } | Rect,
      area: Rect,
      partially = true,
    ): boolean => {
      const rect = getNodeRect(nodeOrRect);
      if (!rect) return false;
      return store.engine.isRectIntersecting(rect, area, partially);
    },
    deleteElements: async ({
      nodes: nodesToRemove = [],
      edges: edgesToRemove = [],
    }: {
      nodes?: (Partial<NodeType> & { id: string })[];
      edges?: (Partial<EdgeType> & { id: string })[];
    }): Promise<{ deletedNodes: NodeType[]; deletedEdges: EdgeType[] }> => {
      const raw = store.engine.deleteElements(
        nodesToRemove.map((n) => n.id),
        edgesToRemove.map((e) => e.id),
      ) as { nodes: Array<{ id: string }>; edges: Array<{ id: string }> };

      let matchingNodes = raw.nodes
        .map((n) => store.nodeLookup.get(n.id)?.internals.userNode)
        .filter((n): n is NodeType => Boolean(n));
      let matchingEdges = raw.edges
        .map((e) => store.edgeLookup.get(e.id))
        .filter((e): e is EdgeType => Boolean(e));

      if (store.onbeforedelete && (matchingNodes.length > 0 || matchingEdges.length > 0)) {
        const res = await store.onbeforedelete({ nodes: matchingNodes, edges: matchingEdges });
        if (res === false) {
          return { deletedNodes: [], deletedEdges: [] };
        }
        if (typeof res === 'object') {
          matchingNodes = res.nodes;
          matchingEdges = res.edges;
        }
      }

      if (matchingNodes.length > 0) {
        store.queueNodeChanges(matchingNodes.map((n) => removeChange(n.id)) as NodeChangeFor<NodeType>[]);
      }
      if (matchingEdges.length > 0) {
        store.queueEdgeChanges(matchingEdges.map((e) => removeChange(e.id)) as EdgeChangeFor<EdgeType>[]);
      }
      if (matchingNodes.length > 0 || matchingEdges.length > 0) {
        store.ondelete?.({ nodes: matchingNodes, edges: matchingEdges });
      }
      return { deletedNodes: matchingNodes, deletedEdges: matchingEdges };
    },
    screenToFlowPosition: (
      position: XYPosition,
      options: { snapToGrid: boolean } = { snapToGrid: true },
    ): XYPosition => {
      const bounds = store.domNode?.getBoundingClientRect();
      const corrected = {
        x: position.x - (bounds?.left ?? 0),
        y: position.y - (bounds?.top ?? 0),
      };
      const useSnap = Boolean(options.snapToGrid && store.snapGrid);
      return pointToRendererPoint(
        corrected,
        [store.viewport.x, store.viewport.y, store.viewport.zoom],
        useSnap,
        store.snapGrid ?? [1, 1],
      );
    },
    flowToScreenPosition: (position: XYPosition): XYPosition => {
      const bounds = store.domNode?.getBoundingClientRect();
      const pt = rendererPointToPoint(position, [store.viewport.x, store.viewport.y, store.viewport.zoom]);
      return {
        x: pt.x + (bounds?.left ?? 0),
        y: pt.y + (bounds?.top ?? 0),
      };
    },
    addNodes: (payload: NodeType | NodeType[]) => {
      const list = Array.isArray(payload) ? payload : [payload];
      store.queueNodeChanges(list.map((n) => addChange(n as never)) as NodeChangeFor<NodeType>[]);
    },
    addEdges: (payload: EdgeType | EdgeType[]) => {
      const list = Array.isArray(payload) ? payload : [payload];
      store.queueEdgeChanges(list.map((e) => addChange(e as never)) as EdgeChangeFor<EdgeType>[]);
    },
    updateNode,
    updateNodeData: (
      id: string,
      dataUpdate: Partial<NodeType['data']> | ((node: NodeType) => Partial<NodeType['data']>),
      options?: { replace?: boolean },
    ) => {
      const node = store.nodeLookup.get(id)?.internals.userNode;
      if (!node) return;
      const nextData = typeof dataUpdate === 'function' ? dataUpdate(node) : dataUpdate;
      store.queueNodeChanges([
        (options?.replace
          ? dataChange(id, nextData, true)
          : dataChange(id, nextData, false)) as NodeChangeFor<NodeType>,
      ]);
    },
    changeParent: (nodeId: string, parentId: string | null) => {
      const next = store.engine.changeParent(nodeId, parentId) as
        | { x: number; y: number }
        | undefined;
      if (next) {
        updateNode(nodeId, {
          parentId: parentId ?? undefined,
          position: { x: next.x, y: next.y },
        } as Partial<NodeType>);
      }
    },
    updateEdge,
    updateEdgeData: (
      id: string,
      dataUpdate:
        | Partial<NonNullable<EdgeType['data']>>
        | ((edge: EdgeType) => Partial<NonNullable<EdgeType['data']>>),
      options?: { replace?: boolean },
    ) => {
      const edge = store.edgeLookup.get(id);
      if (!edge) return;
      const nextData = typeof dataUpdate === 'function' ? dataUpdate(edge) : dataUpdate;
      store.queueEdgeChanges([
        (options?.replace
          ? dataChange(id, nextData, true)
          : dataChange(id, nextData, false)) as EdgeChangeFor<EdgeType>,
      ]);
    },
    toObject: (): { nodes: NodeType[]; edges: EdgeType[]; viewport: Viewport } => ({
      nodes: store.nodes.map((n) => ({ ...n, position: { ...n.position } })),
      edges: store.edges.map((e) => ({ ...e })),
      viewport: { x: store.viewport.x, y: store.viewport.y, zoom: store.viewport.zoom },
    }),
    getNodesBounds: (targets: (NodeType | InternalNode<NodeType> | string)[]): Rect => {
      const resolved = targets
        .map((t) => {
          if (typeof t === 'string') return store.nodeLookup.get(t)?.internals.userNode;
          return 'internals' in t ? t.internals.userNode : t;
        })
        .filter((n): n is NodeType => Boolean(n))
        .map(toEngineNode);
      return getNodesBoundsSystem(resolved, { nodeOrigin: store.nodeOrigin });
    },
    getNodeConnections: ({
      type,
      handleId,
      nodeId,
    }: {
      type?: HandleType;
      nodeId: string;
      handleId?: string | null;
    }): NodeConnection[] => store.getNodeConnections({ type, handleId, nodeId }),
  };
}
