import { useSvelteFlowStore } from '../store/index.js';
export function useNodes() {
    const store = useSvelteFlowStore();
    return {
        get current() {
            return store.nodes;
        },
    };
}
export function useNode(id) {
    const store = useSvelteFlowStore();
    const node = $derived.by(() => {
        void store.nodes;
        return store.nodeLookup.get(id)?.internals.userNode;
    });
    return {
        get current() {
            return node;
        },
    };
}
export function useEdges() {
    const store = useSvelteFlowStore();
    return {
        get current() {
            return store.edges;
        },
    };
}
export function useEdge(id) {
    const store = useSvelteFlowStore();
    const edge = $derived.by(() => {
        void store.edges;
        return store.edgeLookup.get(id);
    });
    return {
        get current() {
            return edge;
        },
    };
}
export function useViewport() {
    const store = useSvelteFlowStore();
    return {
        get current() {
            return store.viewport;
        },
        set current(viewport) {
            store.viewport = viewport;
        },
        update(updateFn) {
            store.viewport = updateFn(store.viewport);
        },
        set(viewport) {
            store.viewport = viewport;
        },
    };
}
