import type { InternalNode, Node } from '../types/index.js';
export declare function useInternalNode<NodeType extends Node = Node>(params: () => {
    id: string;
}): {
    current: InternalNode<NodeType> | undefined;
};
//# sourceMappingURL=useInternalNode.svelte.d.ts.map