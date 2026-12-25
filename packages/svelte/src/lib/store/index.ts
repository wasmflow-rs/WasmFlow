import { getContext, setContext } from 'svelte';
import type { Edge, Node } from '../types/index.js';
import type { ProviderContext, StoreContext, SvelteFlowStore } from './types.js';

export const storeContextKey = Symbol('wasmflow-svelte-store');
export const key = storeContextKey;

export function setStoreContext<
  NodeType extends Node = Node,
  EdgeType extends Edge = Edge,
>(ctx: StoreContext<NodeType, EdgeType> | ProviderContext<NodeType, EdgeType>): void {
  setContext(storeContextKey, ctx);
}

export function getStoreContext<
  NodeType extends Node = Node,
  EdgeType extends Edge = Edge,
>(): StoreContext<NodeType, EdgeType> | undefined {
  return getContext<StoreContext<NodeType, EdgeType> | undefined>(storeContextKey);
}

export function useSvelteFlowStore<
  NodeType extends Node = Node,
  EdgeType extends Edge = Edge,
>(): SvelteFlowStore<NodeType, EdgeType> {
  const ctx = getStoreContext<NodeType, EdgeType>();
  if (!ctx) {
    throw new Error(
      'Seems like you have not used SvelteFlowProvider or SvelteFlow as an ancestor. Please wrap your component inside <SvelteFlowProvider> or <SvelteFlow>.',
    );
  }
  return ctx.getStore();
}

export { createSvelteFlowStore, idleConnection } from './create-store.svelte.js';
export {
  getNodeIdContext,
  setNodeIdContext,
  getEdgeIdContext,
  setEdgeIdContext,
} from './context.js';
export type {
  SvelteFlowStore,
  StoreContext,
  ProviderContext,
  MeasurementBatchItem,
  InternalNodeUpdate,
} from './types.js';
