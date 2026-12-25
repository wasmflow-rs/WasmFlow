import type { Edge, Node, OnSelectionChange } from '../types/index.js';
export declare function useOnSelectionChange<NodeType extends Node = Node, EdgeType extends Edge = Edge>(params: () => {
    onChange: OnSelectionChange<NodeType, EdgeType>;
}): void;
//# sourceMappingURL=useOnSelectionChange.svelte.d.ts.map