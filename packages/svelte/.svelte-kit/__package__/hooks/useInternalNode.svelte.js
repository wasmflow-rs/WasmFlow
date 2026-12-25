import { useSvelteFlowStore } from '../store/index.js';
export function useInternalNode(params) {
    const store = useSvelteFlowStore();
    const node = $derived.by(() => {
        void store.nodes;
        void store.internalNodes;
        const { id } = params();
        return store.nodeLookup.get(id);
    });
    return {
        get current() {
            return node;
        },
    };
}
