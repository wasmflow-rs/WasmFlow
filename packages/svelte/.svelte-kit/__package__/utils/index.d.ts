import type { Edge } from '../types/edges.js';
import type { Node } from '../types/nodes.js';
export { addEdge, reconnectEdge } from './edges.js';
export { getElementsData, shallowElementData } from './data.js';
export { matchesKeyDefinitions, isModifierReleased, normalizeKeyDefinitions } from './keyboard.js';
export { mergeStyles, toStyleString, toEngineNode, toEngineEdge, getMarkerUrl } from './style.js';
export declare function isNode<NodeType extends Node = Node>(element: unknown): element is NodeType;
export declare function isEdge<EdgeType extends Edge = Edge>(element: unknown): element is EdgeType;
export declare function areConnectionMapsEqual(a: Map<string, {
    edgeId: string;
}>, b: Map<string, {
    edgeId: string;
}>): boolean;
export declare function handleConnectionChange<T extends {
    edgeId: string;
}>(current: Map<string, T>, previous: Map<string, T>, cb?: (connections: T[]) => void): void;
//# sourceMappingURL=index.d.ts.map