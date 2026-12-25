import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import {
  applyEdgeChanges,
  applyNodeChanges,
  areSetsEqual,
  errorMessages,
  getConnectionLookupKey,
  getElementsData,
  getNodesBounds as systemGetNodesBounds,
  shallowElementData,
  type ConnectionState,
  type EdgeChange,
  type FitBoundsOptions,
  type HandleType,
  type NodeChange,
  type NodeConnection,
  type OnViewportChange,
  type Rect,
  type SetCenterOptions,
  type Viewport,
  type ViewportHelperFunctionOptions,
  type XYPosition,
} from '@wasmflow/system';
import { useNodeId, useStoreApi } from '../contexts';
import { useBatchContext } from '../components/BatchProvider';
import { isEdge, isNode, type ElementDataSnapshot } from '../utils/general';
import type {
  Edge,
  FitViewOptions,
  InternalNode,
  InternalNodeUpdate,
  Node,
  OnEdgesChange,
  OnNodesChange,
  OnSelectionChangeFunc,
  UpdateNodeInternals,
  UseHandleConnectionsParams,
  UseNodeConnectionsParams,
  WasmFlowInstance,
} from '../types';
import {
  useConnectionStore,
  useEdgesStore,
  useEqualSelector,
  useNodesStore,
  useOptionsStore,
  useReactFlowStoreApi,
  useSelectionStore,
  useShallow,
  useViewportStore,
  useWasmFlowStore,
} from './storeHooks';

export {
  useWasmFlowStore,
  useReactFlowStoreApi,
  useOptionsStore,
  useNodesStore,
  useEdgesStore,
  useViewportStore,
  useConnectionStore,
  useSelectionStore,
  useShallow,
  useEqualSelector,
};
export { useKeyPress, type UseKeyPressOptions } from './useKeyPress';
export { useIsomorphicLayoutEffect } from './useIsomorphicLayoutEffect';
export { useVisibleNodeIds } from './useVisibleNodeIds';
export { useVisibleEdgeIds } from './useVisibleEdgeIds';
export { useResizeObserver } from './useResizeObserver';
export { useNodeObserver } from './useNodeObserver';
export { useViewportSync } from './useViewportSync';
export { useResizeHandler } from './useResizeHandler';
export { useOnInitHandler } from './useOnInitHandler';
export { useGlobalKeyHandler } from './useGlobalKeyHandler';
export { useNodeOrEdgeTypesWarning } from './useNodeOrEdgeTypesWarning';
export { useStylesLoadedWarning } from './useStylesLoadedWarning';

export type UseNodesInitializedOptions = {
  includeHiddenNodes?: boolean;
};

export type UseOnViewportChangeOptions = {
  onStart?: OnViewportChange;
  onChange?: OnViewportChange;
  onEnd?: OnViewportChange;
};

export type UseOnSelectionChangeOptions<NodeType extends Node = Node, EdgeType extends Edge = Edge> = {
  onChange: OnSelectionChangeFunc<NodeType, EdgeType>;
};

export function useNodes<NodeType extends Node = Node>(): NodeType[] {
  return useNodesStore((s) => s.nodes) as NodeType[];
}

export function useNode<NodeType extends Node = Node>(id: string): NodeType | undefined {
  const { pubSub, nodesStore } = useStoreApi<NodeType>();
  const subscribe = useCallback(
    (onStoreChange: () => void) => pubSub.subscribeToNode(id, onStoreChange),
    [pubSub, id],
  );
  const getSnapshot = () => {
    const internal = nodesStore.getState().nodeLookup.get(id);
    if (!internal) {
      return undefined;
    }
    return (internal.internals.userNode ??
      nodesStore.getState().nodes.find((n) => n.id === id)) as NodeType | undefined;
  };
  return useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
}

export function useInternalNode<NodeType extends Node = Node>(id: string): InternalNode<NodeType> | undefined {
  const { pubSub, nodesStore } = useStoreApi<NodeType>();
  const subscribe = useCallback(
    (onStoreChange: () => void) => pubSub.subscribeToNode(id, onStoreChange),
    [pubSub, id],
  );
  const getSnapshot = () => nodesStore.getState().nodeLookup.get(id) as InternalNode<NodeType> | undefined;
  return useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
}

export function useInternalNodes<NodeType extends Node = Node>(): InternalNode<NodeType>[];
export function useInternalNodes<NodeType extends Node = Node>(ids: readonly string[]): InternalNode<NodeType>[];
export function useInternalNodes<NodeType extends Node = Node>(
  ids?: readonly string[],
): InternalNode<NodeType>[] {
  const { pubSub, nodesStore } = useStoreApi<NodeType>();
  const hasIds = ids !== undefined;
  const nodeIds = useShallow((value: readonly string[]) => new Set(value))(ids ?? []);

  const subscribe = useCallback(
    (onStoreChange: () => void) =>
      hasIds ? pubSub.subscribeToNodes(nodeIds, onStoreChange) : nodesStore.subscribe(onStoreChange),
    [hasIds, pubSub, nodeIds, nodesStore],
  );

  const selectSnapshot = useShallow(() => {
    const state = nodesStore.getState();
    if (!hasIds) {
      return state.internalNodes;
    }
    const result: InternalNode<NodeType>[] = [];
    for (const id of nodeIds) {
      const node = state.nodeLookup.get(id);
      if (node) {
        result.push(node);
      }
    }
    return result;
  });

  const getSnapshot = () => selectSnapshot(undefined);
  return useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
}

export function useEdges<EdgeType extends Edge = Edge>(): EdgeType[] {
  return useEdgesStore((s) => s.edges) as EdgeType[];
}

export function useEdge<EdgeType extends Edge = Edge>(id: string): EdgeType | undefined {
  const { pubSub, edgesStore } = useStoreApi<Node, EdgeType>();
  const subscribe = useCallback(
    (onStoreChange: () => void) => pubSub.subscribeToEdge(id, onStoreChange),
    [pubSub, id],
  );
  const getSnapshot = () => edgesStore.getState().edgeLookup.get(id) as EdgeType | undefined;
  return useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
}

export function useViewport(): Viewport {
  return useViewportStore((s) => s.viewport);
}

export function useConnection<
  NodeType extends Node = Node,
  SelectorReturn = ConnectionState<InternalNode<NodeType>>,
>(
  connectionSelector?: (connection: ConnectionState<InternalNode<NodeType>>) => SelectorReturn,
): SelectorReturn {
  return useConnectionStore(
    useShallow(({ connection }) =>
      connectionSelector
        ? connectionSelector(connection as ConnectionState<InternalNode<NodeType>>)
        : (connection as SelectorReturn),
    ),
  );
}

export function useConnectionStateForHandle(handle: {
  nodeId: string;
  type: HandleType;
  id: string | null;
}) {
  const { pubSub, connectionStore } = useStoreApi();
  const subscribe = useCallback(
    (onStoreChange: () => void) => pubSub.subscribeToConnectionForHandle(handle, onStoreChange),
    [pubSub, handle.nodeId, handle.type, handle.id],
  );
  const getSnapshot = () => connectionStore.getState();
  return useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
}

export function useNodesInitialized(options?: UseNodesInitializedOptions): boolean {
  return useNodesStore((s) => {
    if (!s.internalNodes.length) {
      return false;
    }
    if (options?.includeHiddenNodes) {
      return s.internalNodes.every(
        (n) => n.measured.width !== undefined && n.measured.height !== undefined,
      );
    }
    return s.nodesInitialized;
  });
}

export function useNodesState<NodeType extends Node = Node>(
  initialNodes: NodeType[],
): [NodeType[], React.Dispatch<React.SetStateAction<NodeType[]>>, OnNodesChange<NodeType>] {
  const [nodes, setNodes] = useState<NodeType[]>(initialNodes);
  const onNodesChange: OnNodesChange<NodeType> = useCallback(
    (changes) => setNodes((nds) => applyNodeChanges(changes, nds)),
    [],
  );
  return [nodes, setNodes, onNodesChange];
}

export function useEdgesState<EdgeType extends Edge = Edge>(
  initialEdges: EdgeType[],
): [EdgeType[], React.Dispatch<React.SetStateAction<EdgeType[]>>, OnEdgesChange<EdgeType>] {
  const [edges, setEdges] = useState<EdgeType[]>(initialEdges);
  const onEdgesChange: OnEdgesChange<EdgeType> = useCallback(
    (changes) => setEdges((eds) => applyEdgeChanges(changes, eds)),
    [],
  );
  return [edges, setEdges, onEdgesChange];
}

export function useUpdateNodeInternals(): UpdateNodeInternals {
  const store = useStoreApi();
  return useCallback(
    (id: string | string[]) => {
      const updateIds = Array.isArray(id) ? id : [id];
      const run = () => {
        if (store.isDestroyed()) {
          return;
        }
        const root = store.optionsStore.getState().paneNode ?? store.optionsStore.getState().domNode;
        if (!root) {
          return;
        }
        const updates = new Map<string, InternalNodeUpdate>();
        for (const updateId of updateIds) {
          const escaped =
            typeof CSS !== 'undefined' && typeof CSS.escape === 'function'
              ? CSS.escape(updateId)
              : updateId.replace(/"/g, '\\"');
          const el = root.querySelector(`.wasm-flow__node[data-id="${escaped}"]`) as HTMLElement | null;
          if (el) {
            updates.set(updateId, { id: updateId, nodeElement: el, force: true });
          }
        }
        if (updates.size > 0) {
          store.updateNodeInternals(updates, { triggerFitView: false });
        }
      };
      if (typeof requestAnimationFrame === 'function') {
        requestAnimationFrame(run);
      } else {
        setTimeout(run, 0);
      }
    },
    [store],
  );
}

export function useNodesData<NodeType extends Node = Node>(
  nodeId: string,
): ElementDataSnapshot<NodeType> | null;
export function useNodesData<NodeType extends Node = Node>(
  nodeIds: string[],
): ElementDataSnapshot<NodeType>[];
export function useNodesData<NodeType extends Node = Node>(
  nodeIds: string | string[],
): ElementDataSnapshot<NodeType> | null | ElementDataSnapshot<NodeType>[] {
  const isSingleId = !Array.isArray(nodeIds);
  const { pubSub, nodesStore } = useStoreApi<NodeType>();
  const ids = useShallow((value: string | string[]) => new Set(typeof value === 'string' ? [value] : value))(
    nodeIds,
  );
  const subscribe = useCallback(
    (onStoreChange: () => void) => pubSub.subscribeToNodes(ids, onStoreChange),
    [pubSub, ids],
  );
  const selectSnapshot = useEqualSelector(() => {
    const { nodeLookup } = nodesStore.getState();
    return getElementsData<NodeType>(isSingleId ? (nodeIds as string) : Array.from(ids), (id) => {
      const internal = nodeLookup.get(id);
      return internal ? ((internal.internals.userNode ?? internal) as NodeType) : undefined;
    }) as ElementDataSnapshot<NodeType> | null | ElementDataSnapshot<NodeType>[];
  }, (a, b) => Object.is(a, b) || shallowElementData(a, b));
  const getSnapshot = () => selectSnapshot(undefined);
  return useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
}

export function useEdgesData<EdgeType extends Edge = Edge>(
  edgeId: string,
): ElementDataSnapshot<EdgeType> | null;
export function useEdgesData<EdgeType extends Edge = Edge>(
  edgeIds: string[],
): ElementDataSnapshot<EdgeType>[];
export function useEdgesData<EdgeType extends Edge = Edge>(
  edgeIds: string | string[],
): ElementDataSnapshot<EdgeType> | null | ElementDataSnapshot<EdgeType>[] {
  const isSingleId = !Array.isArray(edgeIds);
  const { pubSub, edgesStore } = useStoreApi<Node, EdgeType>();
  const ids = useShallow((value: string | string[]) => new Set(typeof value === 'string' ? [value] : value))(
    edgeIds,
  );
  const subscribe = useCallback(
    (onStoreChange: () => void) => pubSub.subscribeToEdges(ids, onStoreChange),
    [pubSub, ids],
  );
  const selectSnapshot = useEqualSelector(() => {
    const { edgeLookup } = edgesStore.getState();
    return getElementsData<EdgeType>(isSingleId ? (edgeIds as string) : Array.from(ids), (id) =>
      edgeLookup.get(id),
    ) as ElementDataSnapshot<EdgeType> | null | ElementDataSnapshot<EdgeType>[];
  }, (a, b) => Object.is(a, b) || shallowElementData(a, b));
  const getSnapshot = () => selectSnapshot(undefined);
  return useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
}

function areConnectionMapsEqual(
  a: Map<string, NodeConnection> | undefined,
  b: Map<string, NodeConnection> | undefined,
): boolean {
  if (a === b) {
    return true;
  }
  if (!a || !b || a.size !== b.size) {
    return false;
  }
  for (const [key, valA] of a) {
    const valB = b.get(key);
    if (
      !valB ||
      valA.source !== valB.source ||
      valA.target !== valB.target ||
      valA.sourceHandle !== valB.sourceHandle ||
      valA.targetHandle !== valB.targetHandle
    ) {
      return false;
    }
  }
  return true;
}

export function useNodeConnections({
  id,
  handleType,
  handleId,
  onConnect,
  onDisconnect,
}: UseNodeConnectionsParams = {}): NodeConnection[] {
  const ctxNodeId = useNodeId();
  const currentNodeId = id ?? ctxNodeId;

  if (!currentNodeId) {
    throw new Error(errorMessages.error014());
  }

  const prevConnections = useRef<Map<string, NodeConnection> | null>(null);
  const key = getConnectionLookupKey(currentNodeId, handleType, handleId);
  const connections = useEdgesStore(
    useEqualSelector((s) => s.connectionLookup.get(key), areConnectionMapsEqual),
  );

  useEffect(() => {
    if (prevConnections.current && prevConnections.current !== connections) {
      const next = connections ?? new Map<string, NodeConnection>();
      const prevKeys = new Set(prevConnections.current.keys());
      const nextKeys = new Set(next.keys());
      if (!areSetsEqual(prevKeys, nextKeys)) {
        const removed: NodeConnection[] = [];
        const added: NodeConnection[] = [];
        for (const [k, conn] of prevConnections.current) {
          if (!next.has(k)) {
            removed.push(conn);
          }
        }
        for (const [k, conn] of next) {
          if (!prevConnections.current.has(k)) {
            added.push(conn);
          }
        }
        if (removed.length) {
          onDisconnect?.(removed);
        }
        if (added.length) {
          onConnect?.(added);
        }
      }
    }
    prevConnections.current = connections ?? new Map<string, NodeConnection>();
  }, [connections, onConnect, onDisconnect]);

  return useMemo(() => Array.from(connections?.values() ?? []), [connections]);
}

/**
 * Compatibility wrapper matching `@xyflow/react`'s `useHandleConnections`.
 */
export function useHandleConnections({
  type,
  id,
  nodeId,
  onConnect,
  onDisconnect,
}: UseHandleConnectionsParams): NodeConnection[] {
  return useNodeConnections({
    id: nodeId,
    handleType: type,
    handleId: id ?? null,
    onConnect,
    onDisconnect,
  });
}

export function useOnSelectionChange<NodeType extends Node = Node, EdgeType extends Edge = Edge>({
  onChange,
}: UseOnSelectionChangeOptions<NodeType, EdgeType>): void {
  const { optionsStore } = useStoreApi<NodeType, EdgeType>();
  useEffect(() => {
    const handlers = [...optionsStore.getState().onSelectionChangeHandlers, onChange];
    optionsStore.setState({ onSelectionChangeHandlers: handlers });
    return () => {
      optionsStore.setState({
        onSelectionChangeHandlers: optionsStore
          .getState()
          .onSelectionChangeHandlers.filter((h) => h !== onChange),
      });
    };
  }, [optionsStore, onChange]);
}

export function useOnViewportChange({ onStart, onChange, onEnd }: UseOnViewportChangeOptions): void {
  const { optionsStore } = useStoreApi();

  useEffect(() => {
    if (!onStart) {
      return;
    }
    optionsStore.setState({ onViewportChangeStart: onStart });
    return () => {
      if (optionsStore.getState().onViewportChangeStart === onStart) {
        optionsStore.setState({ onViewportChangeStart: undefined });
      }
    };
  }, [optionsStore, onStart]);

  useEffect(() => {
    if (!onChange) {
      return;
    }
    optionsStore.setState({ onViewportChangeHook: onChange });
    return () => {
      if (optionsStore.getState().onViewportChangeHook === onChange) {
        optionsStore.setState({ onViewportChangeHook: undefined });
      }
    };
  }, [optionsStore, onChange]);

  useEffect(() => {
    if (!onEnd) {
      return;
    }
    optionsStore.setState({ onViewportChangeEnd: onEnd });
    return () => {
      if (optionsStore.getState().onViewportChangeEnd === onEnd) {
        optionsStore.setState({ onViewportChangeEnd: undefined });
      }
    };
  }, [optionsStore, onEnd]);
}

export function useMoveSelectedNodes(): (params: {
  direction: { x: number; y: number };
  factor?: number;
}) => void {
  const store = useStoreApi();
  return useCallback(
    ({ direction, factor = 1 }) => {
      if (store.isDestroyed()) {
        return;
      }
      const snap = store.optionsStore.getState().snapToGrid;
      const grid = store.optionsStore.getState().snapGrid;
      const dx = direction.x * (snap ? grid[0] : 5) * factor;
      const dy = direction.y * (snap ? grid[1] : 5) * factor;
      const changes = store.engine.moveSelectedNodes(dx, dy) as NodeChange[];
      if (changes.length) {
        store.emitNodeChanges(changes);
        const first = changes[0];
        if (first.type === 'position' && first.position) {
          const dirLabel =
            direction.x < 0 ? 'left' : direction.x > 0 ? 'right' : direction.y < 0 ? 'up' : 'down';
          store.optionsStore.setState({
            ariaLiveMessage: store.optionsStore
              .getState()
              .ariaLabelConfig['node.a11yDescription.ariaLiveMessage']({
                direction: dirLabel,
                x: Math.round(first.position.x),
                y: Math.round(first.position.y),
              }),
          });
        }
      }
    },
    [store],
  );
}

/**
 * Registers a middleware function to transform node changes.
 */
export function experimental_useOnNodesChangeMiddleware<NodeType extends Node = Node>(
  fn: (changes: NodeChange<NodeType>[]) => NodeChange<NodeType>[],
): void {
  const { optionsStore } = useStoreApi<NodeType>();
  const [symbol] = useState(() => Symbol('nodes-mw'));

  useEffect(() => {
    optionsStore.getState().onNodesChangeMiddlewareMap.set(symbol, fn);
  }, [optionsStore, symbol, fn]);

  useEffect(() => {
    return () => {
      optionsStore.getState().onNodesChangeMiddlewareMap.delete(symbol);
    };
  }, [optionsStore, symbol]);
}

export const useOnNodesChangeMiddleware = experimental_useOnNodesChangeMiddleware;

/**
 * Registers a middleware function to transform edge changes.
 */
export function experimental_useOnEdgesChangeMiddleware<EdgeType extends Edge = Edge>(
  fn: (changes: EdgeChange<EdgeType>[]) => EdgeChange<EdgeType>[],
): void {
  const { optionsStore } = useStoreApi<Node, EdgeType>();
  const [symbol] = useState(() => Symbol('edges-mw'));

  useEffect(() => {
    optionsStore.getState().onEdgesChangeMiddlewareMap.set(symbol, fn);
  }, [optionsStore, symbol, fn]);

  useEffect(() => {
    return () => {
      optionsStore.getState().onEdgesChangeMiddlewareMap.delete(symbol);
    };
  }, [optionsStore, symbol]);
}

export const useOnEdgesChangeMiddleware = experimental_useOnEdgesChangeMiddleware;

export function useWasmFlow<NodeType extends Node = Node, EdgeType extends Edge = Edge>(): WasmFlowInstance<
  NodeType,
  EdgeType
> {
  const store = useStoreApi<NodeType, EdgeType>();
  const batchContext = useBatchContext();
  const panZoom = useOptionsStore((s) => s.panZoom);

  return useMemo<WasmFlowInstance<NodeType, EdgeType>>(() => {
    const setNodes = (payload: NodeType[] | ((nodes: NodeType[]) => NodeType[])) => {
      batchContext.nodeQueue.push(payload as Node[] | ((nodes: Node[]) => Node[]));
    };
    const setEdges = (payload: EdgeType[] | ((edges: EdgeType[]) => EdgeType[])) => {
      batchContext.edgeQueue.push(payload as Edge[] | ((edges: Edge[]) => Edge[]));
    };
    const updateNode = (
      id: string,
      nodeUpdate: Partial<NodeType> | ((node: NodeType) => Partial<NodeType>),
      options: { replace?: boolean } = { replace: false },
    ) => {
      setNodes((prevNodes) =>
        prevNodes.map((node) => {
          if (node.id === id) {
            const nextNode = typeof nodeUpdate === 'function' ? nodeUpdate(node) : nodeUpdate;
            return options.replace && isNode<NodeType>(nextNode)
              ? nextNode
              : { ...node, ...nextNode };
          }
          return node;
        }),
      );
    };
    const updateEdge = (
      id: string,
      edgeUpdate: Partial<EdgeType> | ((edge: EdgeType) => Partial<EdgeType>),
      options: { replace?: boolean } = { replace: false },
    ) => {
      setEdges((prevEdges) =>
        prevEdges.map((edge) => {
          if (edge.id === id) {
            const nextEdge = typeof edgeUpdate === 'function' ? edgeUpdate(edge) : edgeUpdate;
            return options.replace && isEdge<EdgeType>(nextEdge)
              ? nextEdge
              : { ...edge, ...nextEdge };
          }
          return edge;
        }),
      );
    };

    return {
      getNodes: () => store.nodesStore.getState().nodes.map((n) => ({ ...n })),
      setNodes,
      addNodes: (payload) => {
        const arr = Array.isArray(payload) ? payload : [payload];
        batchContext.nodeQueue.push((nodes) => [...nodes, ...arr]);
      },
      getNode: (id) => {
        const internal = store.nodesStore.getState().nodeLookup.get(id);
        return (internal?.internals.userNode ??
          store.nodesStore.getState().nodes.find((n) => n.id === id)) as NodeType | undefined;
      },
      getInternalNode: (id) => store.nodesStore.getState().nodeLookup.get(id),
      getEdges: () => store.edgesStore.getState().edges.map((e) => ({ ...e })),
      setEdges,
      addEdges: (payload) => {
        const arr = Array.isArray(payload) ? payload : [payload];
        batchContext.edgeQueue.push((edges) => [...edges, ...arr]);
      },
      getEdge: (id) => store.edgesStore.getState().edgeLookup.get(id),
      toObject: () => ({
        nodes: store.nodesStore.getState().nodes.map((n) => ({ ...n })),
        edges: store.edgesStore.getState().edges.map((e) => ({ ...e })),
        viewport: store.viewportStore.getState().viewport,
      }),
      deleteElements: (params) => store.deleteElements(params),
      getIntersectingNodes: (node, partially = true, nodes) => {
        const rect = resolveRect(node, store.nodesStore.getState().nodeLookup);
        if (!rect) {
          return [];
        }
        const exclude = 'id' in node ? node.id : undefined;
        const ids = store.engine.getIntersectingNodeIds(rect, partially, exclude) as string[];
        const idSet = new Set(ids);
        const pool = nodes ?? store.nodesStore.getState().nodes;
        return pool.filter((n) => idSet.has(n.id));
      },
      isNodeIntersecting: (node, area, partially = true) => {
        const rect = resolveRect(node, store.nodesStore.getState().nodeLookup);
        if (!rect) {
          return false;
        }
        return store.engine.isRectIntersecting(rect, area, partially);
      },
      updateNode,
      updateNodeData: (id, dataUpdate, options = { replace: false }) => {
        updateNode(
          id,
          (node) => {
            const nextData = typeof dataUpdate === 'function' ? dataUpdate(node) : dataUpdate;
            return options.replace
              ? { ...node, data: nextData as NodeType['data'] }
              : { ...node, data: { ...node.data, ...nextData } };
          },
          options,
        );
      },
      changeParent: (nodeId, parentId) => {
        if (store.isDestroyed()) {
          return;
        }
        const res = store.engine.changeParent(nodeId, parentId ?? undefined) as
          | { nodeId: string; parentId?: string; x: number; y: number }
          | undefined;
        if (res) {
          updateNode(res.nodeId, {
            parentId: res.parentId,
            position: { x: res.x, y: res.y },
          } as unknown as Partial<NodeType>);
        }
      },
      updateEdge,
      updateEdgeData: (id, dataUpdate, options = { replace: false }) => {
        updateEdge(
          id,
          (edge) => {
            const nextData = typeof dataUpdate === 'function' ? dataUpdate(edge) : dataUpdate;
            return options.replace
              ? { ...edge, data: nextData as EdgeType['data'] }
              : { ...edge, data: { ...edge.data, ...nextData } };
          },
          options,
        );
      },
      getNodesBounds: (nodes) => {
        const lookup = store.nodesStore.getState().nodeLookup;
        const resolved = nodes
          .map((item) => {
            const id = typeof item === 'string' ? item : item.id;
            const internal = lookup.get(id);
            if (!internal) {
              return typeof item === 'string' ? null : item;
            }
            return {
              ...internal,
              position: internal.internals.positionAbsolute,
            };
          })
          .filter((n): n is NonNullable<typeof n> => Boolean(n));
        return systemGetNodesBounds(resolved as Node[], {
          nodeOrigin: store.optionsStore.getState().nodeOrigin,
        });
      },
      getNodeConnections: (params) => store.getNodeConnections(params),
      fitView: (options?: FitViewOptions<NodeType>) => {
        const promise = store.requestFitView(options);
        batchContext.nodeQueue.push((nodes) => [...nodes]);
        return promise;
      },
      fitBounds: (bounds: Rect, options?: FitBoundsOptions) => {
        const pz = store.optionsStore.getState().panZoom;
        if (!pz) {
          return Promise.resolve(false);
        }
        const target = store.engine.computeFitBounds(bounds, options?.padding) as Viewport;
        return pz.setViewport(target, {
          duration: options?.duration,
          interpolate: options?.interpolate,
          ease: options?.ease,
        });
      },
      setCenter: (x: number, y: number, options?: SetCenterOptions) => {
        const pz = store.optionsStore.getState().panZoom;
        if (!pz) {
          return Promise.resolve(false);
        }
        const target = store.engine.computeSetCenter(x, y, options?.zoom) as Viewport;
        return pz.setViewport(target, {
          duration: options?.duration,
          interpolate: options?.interpolate,
          ease: options?.ease,
        });
      },
      setViewport: (vp: Viewport, options?: ViewportHelperFunctionOptions) => {
        const pz = store.optionsStore.getState().panZoom;
        return pz ? pz.setViewport(vp, options) : Promise.resolve(false);
      },
      getViewport: () => store.viewportStore.getState().viewport,
      zoomIn: (options?: ViewportHelperFunctionOptions) => {
        const pz = store.optionsStore.getState().panZoom;
        return pz ? pz.zoomBy(1.2, options) : Promise.resolve(false);
      },
      zoomOut: (options?: ViewportHelperFunctionOptions) => {
        const pz = store.optionsStore.getState().panZoom;
        return pz ? pz.zoomBy(1 / 1.2, options) : Promise.resolve(false);
      },
      zoomTo: (zoomLevel: number, options?: ViewportHelperFunctionOptions) => {
        const pz = store.optionsStore.getState().panZoom;
        return pz ? pz.zoomTo(zoomLevel, options) : Promise.resolve(false);
      },
      getZoom: () => store.viewportStore.getState().viewport.zoom,
      screenToFlowPosition: (pos: XYPosition, options?: { snapToGrid?: boolean }) => {
        const rect = store.optionsStore.getState().paneNode?.getBoundingClientRect();
        return store.engine.screenToFlowPosition(
          pos.x - (rect?.left ?? 0),
          pos.y - (rect?.top ?? 0),
          options?.snapToGrid ?? false,
        ) as XYPosition;
      },
      flowToScreenPosition: (pos: XYPosition) => {
        const rect = store.optionsStore.getState().paneNode?.getBoundingClientRect();
        const p = store.engine.flowToScreenPosition(pos.x, pos.y) as XYPosition;
        return { x: p.x + (rect?.left ?? 0), y: p.y + (rect?.top ?? 0) };
      },
      getEngineMetrics: () => store.engine.getMetrics() as any,
      viewportInitialized: Boolean(panZoom),
    };
  }, [store, batchContext, panZoom]);
}

export const useReactFlow = useWasmFlow;

function resolveRect(
  input: Node | { id: string } | Rect,
  lookup: Map<string, InternalNode>,
): Rect | null {
  if ('width' in input && 'height' in input && 'x' in input && 'y' in input) {
    return input as Rect;
  }
  const node = lookup.get(input.id);
  if (!node) {
    return null;
  }
  return {
    x: node.internals.positionAbsolute.x,
    y: node.internals.positionAbsolute.y,
    width: node.measured.width ?? node.width ?? node.initialWidth ?? 0,
    height: node.measured.height ?? node.height ?? node.initialHeight ?? 0,
  };
}
