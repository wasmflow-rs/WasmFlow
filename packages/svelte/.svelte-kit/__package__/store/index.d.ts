import type { Edge, Node } from '../types/index.js';
import type { ProviderContext, StoreContext, SvelteFlowStore } from './types.js';
export declare const storeContextKey: unique symbol;
export declare const key: symbol;
export declare function setStoreContext<NodeType extends Node = Node, EdgeType extends Edge = Edge>(ctx: StoreContext<NodeType, EdgeType> | ProviderContext<NodeType, EdgeType>): void;
export declare function getStoreContext<NodeType extends Node = Node, EdgeType extends Edge = Edge>(): StoreContext<NodeType, EdgeType> | undefined;
export declare function useSvelteFlowStore<NodeType extends Node = Node, EdgeType extends Edge = Edge>(): SvelteFlowStore<NodeType, EdgeType>;
export { createSvelteFlowStore, idleConnection } from './create-store.svelte.js';
export { getNodeIdContext, setNodeIdContext, getEdgeIdContext, setEdgeIdContext, } from './context.js';
export type { SvelteFlowStore, StoreContext, ProviderContext, MeasurementBatchItem, InternalNodeUpdate, } from './types.js';
//# sourceMappingURL=index.d.ts.map