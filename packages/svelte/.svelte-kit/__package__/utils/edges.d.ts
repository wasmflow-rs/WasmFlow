import { type Connection, type EdgeBase, type OnError } from '@wasmflow/system';
import type { Edge } from '../types/edges.js';
export declare function addEdge<EdgeType extends Edge | EdgeBase = Edge>(edgeParams: EdgeType | Connection, edges: EdgeType[], options?: {
    onError?: OnError;
}): EdgeType[];
export declare function reconnectEdge<EdgeType extends Edge | EdgeBase = Edge>(oldEdge: EdgeType, newConnection: Connection, edges: EdgeType[], options?: {
    shouldReplaceId?: boolean;
    onError?: OnError;
}): EdgeType[];
//# sourceMappingURL=edges.d.ts.map