import { useSvelteFlowStore } from '../store/index.js';
export function useNodesInitialized() {
    const store = useSvelteFlowStore();
    return {
        get current() {
            return store.nodesInitialized;
        },
    };
}
export function useViewportInitialized() {
    const store = useSvelteFlowStore();
    return {
        get current() {
            return store.viewportInitialized;
        },
    };
}
export function useInitialized() {
    const store = useSvelteFlowStore();
    return {
        get current() {
            return store.nodesInitialized && store.viewportInitialized;
        },
    };
}
