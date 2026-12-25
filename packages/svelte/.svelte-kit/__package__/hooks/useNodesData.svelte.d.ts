import type { DistributivePick, Node } from '../types/index.js';
export declare function useNodesData<NodeType extends Node = Node>(params: () => {
    nodeIds: string | null | undefined;
}): {
    current: DistributivePick<NodeType, 'id' | 'data' | 'type'> | null;
};
export declare function useNodesData<NodeType extends Node = Node>(params: () => {
    nodeIds: string[];
}): {
    current: DistributivePick<NodeType, 'id' | 'data' | 'type'>[];
};
//# sourceMappingURL=useNodesData.svelte.d.ts.map