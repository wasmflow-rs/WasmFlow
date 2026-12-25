import type { DistributivePick, Edge } from '../types/index.js';
export declare function useEdgesData<EdgeType extends Edge = Edge>(params: () => {
    edgeIds: string | null | undefined;
}): {
    current: DistributivePick<EdgeType, 'id' | 'data' | 'type'> | null;
};
export declare function useEdgesData<EdgeType extends Edge = Edge>(params: () => {
    edgeIds: string[];
}): {
    current: DistributivePick<EdgeType, 'id' | 'data' | 'type'>[];
};
//# sourceMappingURL=useEdgesData.svelte.d.ts.map