import { createContext, useContext, useMemo, type ReactNode } from 'react';
import type { EdgeChange, NodeChange } from '@wasmflow-rs/system';
import { useStoreApi } from '../../contexts';
import { getElementsDiffChanges } from '../../utils/changes';
import type { Edge, Node } from '../../types';
import type { Queue, QueueItem } from './types';
import { useQueue } from './useQueue';

const BatchContext = createContext<{
  nodeQueue: Queue<Node>;
  edgeQueue: Queue<Edge>;
} | null>(null);

/**
 * Holds and flushes batched node and edge update queues for `setNodes`, `addNodes`,
 * `setEdges`, `addEdges`, `updateNode`, and `updateEdge`.
 */
export function BatchProvider<NodeType extends Node = Node, EdgeType extends Edge = Edge>({
  children,
}: {
  children: ReactNode;
}) {
  const store = useStoreApi<NodeType, EdgeType>();
  const { optionsStore, nodesStore, edgesStore } = store;

  const nodeQueueHandler = (queueItems: QueueItem<NodeType>[]) => {
    const { nodes = [], nodeLookup } = nodesStore.getState();
    const {
      onNodesChange,
      fitViewQueued,
      onNodesChangeMiddlewareMap,
      setNodes,
      hasDefaultNodes,
    } = optionsStore.getState();

    let next = nodes;
    for (const payload of queueItems) {
      next = typeof payload === 'function' ? payload(next) : payload;
    }

    let changes = getElementsDiffChanges<NodeType>({
      items: next,
      lookup: nodeLookup,
    }) as NodeChange<NodeType>[];

    for (const middleware of onNodesChangeMiddlewareMap.values()) {
      changes = middleware(changes);
    }

    if (hasDefaultNodes) {
      setNodes(next);
    }

    if (changes.length > 0) {
      onNodesChange?.(changes);
    } else if (fitViewQueued) {
      const flush = () => {
        if (store.isDestroyed()) {
          return;
        }
        if (optionsStore.getState().fitViewQueued) {
          store.flushQueuedFitView(nodesStore.getState().nodesInitialized);
        }
      };
      if (typeof window !== 'undefined' && typeof window.requestAnimationFrame === 'function') {
        window.requestAnimationFrame(flush);
      } else {
        setTimeout(flush, 0);
      }
    }
  };

  const nodeQueue = useQueue<NodeType>(nodeQueueHandler);

  const edgeQueueHandler = (queueItems: QueueItem<EdgeType>[]) => {
    const { edges = [], edgeLookup } = edgesStore.getState();
    const { setEdges, hasDefaultEdges, onEdgesChange, onEdgesChangeMiddlewareMap } =
      optionsStore.getState();

    let next = edges;
    for (const payload of queueItems) {
      next = typeof payload === 'function' ? payload(next) : payload;
    }

    let changes = getElementsDiffChanges<EdgeType>({
      items: next,
      lookup: edgeLookup,
    }) as EdgeChange<EdgeType>[];

    for (const middleware of onEdgesChangeMiddlewareMap.values()) {
      changes = middleware(changes);
    }

    if (hasDefaultEdges) {
      setEdges(next);
    }

    if (changes.length > 0) {
      onEdgesChange?.(changes);
    }
  };

  const edgeQueue = useQueue<EdgeType>(edgeQueueHandler);

  const value = useMemo(
    () => ({ nodeQueue, edgeQueue }) as unknown as { nodeQueue: Queue<Node>; edgeQueue: Queue<Edge> },
    [nodeQueue, edgeQueue],
  );

  return <BatchContext.Provider value={value}>{children}</BatchContext.Provider>;
}

export function useBatchContext() {
  const batchContext = useContext(BatchContext);
  if (!batchContext) {
    throw new Error('useBatchContext must be used within a BatchProvider');
  }
  return batchContext;
}

export type { Queue, QueueItem } from './types';
export { useQueue } from './useQueue';
