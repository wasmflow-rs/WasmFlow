import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import {
  applyEdgeChanges,
  applyNodeChanges,
  getNodesBounds as systemGetNodesBounds,
  isInputDOMNode,
  type ConnectionState,
  type EdgeChange,
  type FitBoundsOptions,
  type HandleType,
  type KeyCode,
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
import type {
  Edge,
  FitViewOptions,
  InternalNode,
  Node,
  OnEdgesChange,
  OnNodesChange,
  OnSelectionChangeFunc,
  WasmFlowInstance,
} from '../types';
import type {
  ConnectionSlice,
  EdgesSlice,
  NodesSlice,
  OptionsSlice,
  SelectionSlice,
  SignalStore,
  ViewportSlice,
} from '../store';

function useSlice<T, R>(store: SignalStore<T>, selector: (state: T) => R): R {
  const getSnapshot = () => selector(store.getState());
  return useSyncExternalStore(store.subscribe, getSnapshot, getSnapshot);
}

export function useOptionsStore<R>(selector: (s: OptionsSlice<any, any>) => R): R {
  return useSlice(useStoreApi().optionsStore, selector);
}
export function useNodesStore<R>(selector: (s: NodesSlice<any>) => R): R {
  return useSlice(useStoreApi().nodesStore, selector);
}
export function useEdgesStore<R>(selector: (s: EdgesSlice<any>) => R): R {
  return useSlice(useStoreApi().edgesStore, selector);
}
export function useViewportStore<R>(selector: (s: ViewportSlice) => R): R {
  return useSlice(useStoreApi().viewportStore, selector);
}
export function useConnectionStore<R>(selector: (s: ConnectionSlice<any>) => R): R {
  return useSlice(useStoreApi().connectionStore, selector);
}
export function useSelectionStore<R>(selector: (s: SelectionSlice) => R): R {
  return useSlice(useStoreApi().selectionStore, selector);
}

export function useNodes<NodeType extends Node = Node>(): NodeType[] {
  return useNodesStore((s) => s.nodes) as NodeType[];
}

export function useNode<NodeType extends Node = Node>(id: string): NodeType | undefined {
  return useNodesStore((s) => s.nodeLookup.get(id)?.internals ? s.nodes.find((n) => n.id === id) : undefined) as
    | NodeType
    | undefined;
}

export function useInternalNode<NodeType extends Node = Node>(id: string): InternalNode<NodeType> | undefined {
  return useNodesStore((s) => s.nodeLookup.get(id)) as InternalNode<NodeType> | undefined;
}

export function useInternalNodes<NodeType extends Node = Node>(): InternalNode<NodeType>[] {
  return useNodesStore((s) => s.internalNodes) as InternalNode<NodeType>[];
}

export function useEdges<EdgeType extends Edge = Edge>(): EdgeType[] {
  return useEdgesStore((s) => s.edges) as EdgeType[];
}

export function useEdge<EdgeType extends Edge = Edge>(id: string): EdgeType | undefined {
  return useEdgesStore((s) => s.edgeLookup.get(id)) as EdgeType | undefined;
}

export function useViewport(): Viewport {
  return useViewportStore((s) => s.viewport);
}

export function useConnection<NodeType extends Node = Node>(): ConnectionState<InternalNode<NodeType>> {
  return useConnectionStore((s) => s.connection) as ConnectionState<InternalNode<NodeType>>;
}

export function useNodesInitialized(options?: { includeHiddenNodes?: boolean }): boolean {
  return useNodesStore((s) => {
    if (!s.internalNodes.length) {
      return false;
    }
    if (options?.includeHiddenNodes) {
      return s.internalNodes.every((n) => n.measured.width !== undefined && n.measured.height !== undefined);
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

export function useUpdateNodeInternals(): (nodeId: string | string[]) => void {
  const store = useStoreApi();
  return useCallback(
    (nodeId: string | string[]) => {
      const ids = Array.isArray(nodeId) ? nodeId : [nodeId];
      const pane = store.optionsStore.getState().paneNode;
      if (!pane) {
        return;
      }
      const zoom = store.viewportStore.getState().transform[2] || 1;
      const items = ids
        .map((id) => {
          const el = pane.querySelector(`[data-id="${CSS.escape(id)}"]`) as HTMLElement | null;
          if (!el) {
            return null;
          }
          const nodeRect = el.getBoundingClientRect();
          const invZoom = zoom === 0 ? 1 : 1 / zoom;
          const measureHandles = (type: HandleType) => {
            const hs = el.querySelectorAll(`.wasm-flow__handle.${type}`);
            if (!hs.length) {
              return null;
            }
            return Array.from(hs).map((h) => {
              const hr = h.getBoundingClientRect();
              return {
                id: h.getAttribute('data-handleid') || null,
                nodeId: id,
                type,
                position: (h.getAttribute('data-handlepos') ?? 'bottom') as any,
                x: (hr.left - nodeRect.left) * invZoom,
                y: (hr.top - nodeRect.top) * invZoom,
                width: hr.width * invZoom,
                height: hr.height * invZoom,
              };
            });
          };
          return {
            id,
            width: el.offsetWidth,
            height: el.offsetHeight,
            handleBounds: {
              source: measureHandles('source'),
              target: measureHandles('target'),
            },
            force: true,
          };
        })
        .filter((x): x is NonNullable<typeof x> => x !== null);
      if (items.length) {
        store.updateNodeMeasurements(items);
      }
    },
    [store],
  );
}

export function useNodesData<NodeType extends Node = Node>(
  nodeIds: string | string[],
): (Pick<NodeType, 'id' | 'type' | 'data'> | null) | Pick<NodeType, 'id' | 'type' | 'data'>[] {
  const version = useNodesStore((s) => s.version);
  const store = useStoreApi<NodeType>();
  return useMemo(() => {
    const lookup = store.nodesStore.getState().nodeLookup;
    if (Array.isArray(nodeIds)) {
      return nodeIds
        .map((id) => lookup.get(id))
        .filter((n): n is InternalNode<NodeType> => Boolean(n))
        .map((n) => ({ id: n.id, type: n.type, data: n.data }));
    }
    const found = lookup.get(nodeIds);
    return found ? { id: found.id, type: found.type, data: found.data } : null;
  }, [Array.isArray(nodeIds) ? nodeIds.join(',') : nodeIds, version, store]);
}

export function useEdgesData<EdgeType extends Edge = Edge>(
  edgeIds: string | string[],
): (Pick<EdgeType, 'id' | 'type' | 'data'> | null) | Pick<EdgeType, 'id' | 'type' | 'data'>[] {
  const version = useEdgesStore((s) => s.version);
  const store = useStoreApi<Node, EdgeType>();
  return useMemo(() => {
    const lookup = store.edgesStore.getState().edgeLookup;
    if (Array.isArray(edgeIds)) {
      return edgeIds
        .map((id) => lookup.get(id))
        .filter((e): e is EdgeType => Boolean(e))
        .map((e) => ({ id: e.id, type: e.type, data: e.data }));
    }
    const found = lookup.get(edgeIds);
    return found ? { id: found.id, type: found.type, data: found.data } : null;
  }, [Array.isArray(edgeIds) ? edgeIds.join(',') : edgeIds, version, store]);
}

export function useNodeConnections(params?: {
  id?: string;
  handleType?: HandleType;
  handleId?: string;
  onConnect?: (connections: NodeConnection[]) => void;
  onDisconnect?: (connections: NodeConnection[]) => void;
}): NodeConnection[] {
  const ctxId = useNodeId();
  const nodeId = params?.id ?? ctxId;
  const edgeVersion = useEdgesStore((s) => s.version);
  const store = useStoreApi();
  const prevRef = useRef<NodeConnection[]>([]);

  const connections = useMemo(() => {
    if (!nodeId) {
      return [];
    }
    return store.getNodeConnections({
      nodeId,
      type: params?.handleType,
      handleId: params?.handleId ?? null,
    });
  }, [nodeId, params?.handleType, params?.handleId, edgeVersion, store]);

  useEffect(() => {
    const prev = prevRef.current;
    const prevKeys = new Set(prev.map((c) => c.edgeId));
    const currKeys = new Set(connections.map((c) => c.edgeId));
    const added = connections.filter((c) => !prevKeys.has(c.edgeId));
    const removed = prev.filter((c) => !currKeys.has(c.edgeId));
    if (added.length) {
      params?.onConnect?.(added);
    }
    if (removed.length) {
      params?.onDisconnect?.(removed);
    }
    prevRef.current = connections;
  }, [connections, params?.onConnect, params?.onDisconnect]);

  return connections;
}

export function useKeyPress(
  keyCode?: KeyCode | null,
  options?: { target?: EventTarget | null; actInsideInputWithModifier?: boolean },
): boolean {
  const [pressed, setPressed] = useState(false);

  useEffect(() => {
    if (!keyCode) {
      setPressed(false);
      return;
    }
    const keys = (Array.isArray(keyCode) ? keyCode : [keyCode]).map((k) => k.toLowerCase());
    const target = options?.target ?? (typeof window !== 'undefined' ? window : null);
    if (!target) {
      return;
    }

    const match = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      const c = e.code.toLowerCase();
      return keys.some((pattern) => {
        if (pattern.includes('+')) {
          const parts = pattern.split('+');
          const main = parts[parts.length - 1];
          const needMod = parts.includes('meta') || parts.includes('ctrl');
          const needShift = parts.includes('shift');
          const needAlt = parts.includes('alt');
          const hasMod = e.metaKey || e.ctrlKey;
          return (k === main || c === main) && (!needMod || hasMod) && (!needShift || e.shiftKey) && (!needAlt || e.altKey);
        }
        return k === pattern || c === pattern;
      });
    };

    const down = (ev: Event) => {
      const e = ev as KeyboardEvent;
      if (isInputDOMNode(e) && !(options?.actInsideInputWithModifier && (e.metaKey || e.ctrlKey))) {
        return;
      }
      if (match(e)) {
        setPressed(true);
      }
    };
    const up = (ev: Event) => {
      const e = ev as KeyboardEvent;
      if (match(e) || e.key === 'Meta' || e.key === 'Control') {
        setPressed(false);
      }
    };
    const blur = () => setPressed(false);

    target.addEventListener('keydown', down);
    target.addEventListener('keyup', up);
    window.addEventListener('blur', blur);
    return () => {
      target.removeEventListener('keydown', down);
      target.removeEventListener('keyup', up);
      window.removeEventListener('blur', blur);
    };
  }, [Array.isArray(keyCode) ? keyCode.join(',') : keyCode, options?.target, options?.actInsideInputWithModifier]);

  return pressed;
}

export function useOnSelectionChange<NodeType extends Node = Node, EdgeType extends Edge = Edge>({
  onChange,
}: {
  onChange: OnSelectionChangeFunc<NodeType, EdgeType>;
}): void {
  const store = useStoreApi<NodeType, EdgeType>();
  useEffect(() => {
    const handlers = [...store.optionsStore.getState().onSelectionChangeHandlers, onChange];
    store.optionsStore.setState({ onSelectionChangeHandlers: handlers });
    return () => {
      store.optionsStore.setState({
        onSelectionChangeHandlers: store.optionsStore
          .getState()
          .onSelectionChangeHandlers.filter((h) => h !== onChange),
      });
    };
  }, [store, onChange]);
}

export function useOnViewportChange({
  onStart,
  onChange,
  onEnd,
}: {
  onStart?: OnViewportChange;
  onChange?: OnViewportChange;
  onEnd?: OnViewportChange;
}): void {
  const store = useStoreApi();
  useEffect(() => {
    const prev = store.optionsStore.getState();
    store.optionsStore.setState({
      onMoveStart: onStart ? (_e, vp) => onStart(vp) : prev.onMoveStart,
      onViewportChange: onChange ?? prev.onViewportChange,
      onMoveEnd: onEnd ? (_e, vp) => onEnd(vp) : prev.onMoveEnd,
    });
  }, [store, onStart, onChange, onEnd]);
}

export function useMoveSelectedNodes(): (params: { direction: { x: number; y: number }; factor?: number }) => void {
  const store = useStoreApi();
  return useCallback(
    ({ direction, factor = 1 }) => {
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
            ariaLiveMessage: store.optionsStore.getState().ariaLabelConfig['node.a11yDescription.ariaLiveMessage']({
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

export function useOnNodesChangeMiddleware<NodeType extends Node = Node>(
  mw: (changes: NodeChange<NodeType>[]) => NodeChange<NodeType>[],
): void {
  const store = useStoreApi<NodeType>();
  useEffect(() => {
    const key = Symbol('nodes-mw');
    store.optionsStore.getState().nodesChangeMiddlewares.set(key, mw);
    return () => {
      store.optionsStore.getState().nodesChangeMiddlewares.delete(key);
    };
  }, [store, mw]);
}

export function useOnEdgesChangeMiddleware<EdgeType extends Edge = Edge>(
  mw: (changes: EdgeChange<EdgeType>[]) => EdgeChange<EdgeType>[],
): void {
  const store = useStoreApi<Node, EdgeType>();
  useEffect(() => {
    const key = Symbol('edges-mw');
    store.optionsStore.getState().edgesChangeMiddlewares.set(key, mw);
    return () => {
      store.optionsStore.getState().edgesChangeMiddlewares.delete(key);
    };
  }, [store, mw]);
}

export function useWasmFlow<NodeType extends Node = Node, EdgeType extends Edge = Edge>(): WasmFlowInstance<
  NodeType,
  EdgeType
> {
  const store = useStoreApi<NodeType, EdgeType>();
  const panZoom = useOptionsStore((s) => s.panZoom);

  return useMemo<WasmFlowInstance<NodeType, EdgeType>>(
    () => ({
      getNodes: () => store.nodesStore.getState().nodes,
      setNodes: (payload) => {
        const current = store.nodesStore.getState().nodes;
        const next = typeof payload === 'function' ? payload(current) : payload;
        if (store.optionsStore.getState().hasDefaultNodes) {
          store.setNodes(next);
        } else {
          const changes: NodeChange<NodeType>[] = [
            ...current.map((n) => ({ id: n.id, type: 'remove' as const })),
            ...next.map((n) => ({ id: n.id, type: 'add' as const, item: n })),
          ];
          store.emitNodeChanges(changes);
        }
      },
      addNodes: (payload) => {
        const arr = Array.isArray(payload) ? payload : [payload];
        store.emitNodeChanges(arr.map((item) => ({ id: item.id, type: 'add', item })));
      },
      getNode: (id) => store.nodesStore.getState().nodes.find((n) => n.id === id),
      getInternalNode: (id) => store.nodesStore.getState().nodeLookup.get(id),
      getEdges: () => store.edgesStore.getState().edges,
      setEdges: (payload) => {
        const current = store.edgesStore.getState().edges;
        const next = typeof payload === 'function' ? payload(current) : payload;
        if (store.optionsStore.getState().hasDefaultEdges) {
          store.setEdges(next);
        } else {
          const changes: EdgeChange<EdgeType>[] = [
            ...current.map((e) => ({ id: e.id, type: 'remove' as const })),
            ...next.map((e) => ({ id: e.id, type: 'add' as const, item: e })),
          ];
          store.emitEdgeChanges(changes);
        }
      },
      addEdges: (payload) => {
        const arr = Array.isArray(payload) ? payload : [payload];
        store.emitEdgeChanges(arr.map((item) => ({ id: item.id, type: 'add', item })));
      },
      getEdge: (id) => store.edgesStore.getState().edgeLookup.get(id),
      toObject: () => ({
        nodes: store.nodesStore.getState().nodes,
        edges: store.edgesStore.getState().edges,
        viewport: store.viewportStore.getState().viewport,
      }),
      deleteElements: (params) => store.deleteElements(params),
      getIntersectingNodes: (node, partially = true) => {
        const rect = resolveRect(node, store.nodesStore.getState().nodeLookup);
        if (!rect) {
          return [];
        }
        const exclude = 'id' in node ? node.id : undefined;
        const ids = store.engine.getIntersectingNodeIds(rect, partially, exclude) as string[];
        const idSet = new Set(ids);
        return store.nodesStore.getState().nodes.filter((n) => idSet.has(n.id));
      },
      isNodeIntersecting: (node, area, partially = true) => {
        const rect = resolveRect(node, store.nodesStore.getState().nodeLookup);
        if (!rect) {
          return false;
        }
        return store.engine.isRectIntersecting(rect, area, partially);
      },
      updateNode: (id, nodeUpdate, options) => {
        const existing = store.nodesStore.getState().nodes.find((n) => n.id === id);
        if (!existing) {
          return;
        }
        const patch = typeof nodeUpdate === 'function' ? nodeUpdate(existing) : nodeUpdate;
        if (options?.replace) {
          store.emitNodeChanges([{ id, type: 'replace', item: patch as NodeType }]);
        } else {
          store.emitNodeChanges([{ id, type: 'update', item: patch }]);
        }
      },
      updateNodeData: (id, dataUpdate, options) => {
        const existing = store.nodesStore.getState().nodes.find((n) => n.id === id);
        if (!existing) {
          return;
        }
        const patch = typeof dataUpdate === 'function' ? dataUpdate(existing) : dataUpdate;
        store.emitNodeChanges([
          options?.replace
            ? { id, type: 'data', data: patch as NodeType['data'], replace: true }
            : { id, type: 'data', data: patch },
        ]);
      },
      changeParent: (nodeId, parentId) => {
        const res = store.engine.changeParent(nodeId, parentId ?? undefined) as
          | { nodeId: string; parentId?: string; x: number; y: number }
          | undefined;
        if (res) {
          store.emitNodeChanges([
            {
              id: res.nodeId,
              type: 'update',
              item: { parentId: res.parentId, position: { x: res.x, y: res.y } } as unknown as Partial<NodeType>,
            },
          ]);
        }
      },
      updateEdge: (id, edgeUpdate, options) => {
        const existing = store.edgesStore.getState().edgeLookup.get(id);
        if (!existing) {
          return;
        }
        const patch = typeof edgeUpdate === 'function' ? edgeUpdate(existing) : edgeUpdate;
        if (options?.replace) {
          store.emitEdgeChanges([{ id, type: 'replace', item: patch as EdgeType }]);
        } else {
          store.emitEdgeChanges([{ id, type: 'update', item: patch }]);
        }
      },
      updateEdgeData: (id, dataUpdate, options) => {
        const existing = store.edgesStore.getState().edgeLookup.get(id);
        if (!existing) {
          return;
        }
        const patch = typeof dataUpdate === 'function' ? dataUpdate(existing) : dataUpdate;
        store.emitEdgeChanges([
          options?.replace
            ? { id, type: 'data', data: patch as NonNullable<EdgeType['data']>, replace: true }
            : { id, type: 'data', data: patch as Partial<NonNullable<EdgeType['data']>> },
        ]);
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
        return systemGetNodesBounds(resolved as Node[], { nodeOrigin: store.optionsStore.getState().nodeOrigin });
      },
      getNodeConnections: (params) => store.getNodeConnections(params),
      fitView: (options?: FitViewOptions<NodeType>) => {
        const pz = store.optionsStore.getState().panZoom;
        if (!pz) {
          return Promise.resolve(false);
        }
        const target = store.engine.computeFitView({
          padding: options?.padding,
          includeHiddenNodes: options?.includeHiddenNodes,
          minZoom: options?.minZoom,
          maxZoom: options?.maxZoom,
          nodeIds: options?.nodes?.map((n) => n.id),
        }) as Viewport | undefined;
        if (!target) {
          return Promise.resolve(false);
        }
        return pz.setViewport(target, { duration: options?.duration, interpolate: options?.interpolate });
      },
      fitBounds: (bounds: Rect, options?: FitBoundsOptions) => {
        const pz = store.optionsStore.getState().panZoom;
        if (!pz) {
          return Promise.resolve(false);
        }
        const target = store.engine.computeFitBounds(bounds, options?.padding) as Viewport;
        return pz.setViewport(target, { duration: options?.duration, interpolate: options?.interpolate });
      },
      setCenter: (x: number, y: number, options?: SetCenterOptions) => {
        const pz = store.optionsStore.getState().panZoom;
        if (!pz) {
          return Promise.resolve(false);
        }
        const target = store.engine.computeSetCenter(x, y, options?.zoom) as Viewport;
        return pz.setViewport(target, { duration: options?.duration, interpolate: options?.interpolate });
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
    }),
    [store, panZoom],
  );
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
