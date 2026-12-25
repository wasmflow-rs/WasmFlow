import { useSvelteFlowStore } from '../store/index.js';
export function useConnection() {
    const store = useSvelteFlowStore();
    return {
        get current() {
            return store.connection;
        },
    };
}
