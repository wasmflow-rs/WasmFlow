import { type ConnectionState, type Viewport } from '@wasmflow/system';
import type { Edge, InternalNode, Node } from '../types/index.js';
import type { SvelteFlowStore } from './types.js';
export declare const idleConnection: ConnectionState<InternalNode>;
export declare function createSvelteFlowStore<NodeType extends Node = Node, EdgeType extends Edge = Edge>(options?: {
    id?: string;
    initialNodes?: NodeType[];
    initialEdges?: EdgeType[];
    initialViewport?: Viewport;
}): SvelteFlowStore<NodeType, EdgeType>;
//# sourceMappingURL=create-store.svelte.d.ts.map