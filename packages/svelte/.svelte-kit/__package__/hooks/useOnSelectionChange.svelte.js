import { useSvelteFlowStore } from './useSvelteFlowStore.js';
export function useOnSelectionChange(params) {
    const store = useSvelteFlowStore();
    const symbol = Symbol();
    $effect(() => {
        const { onChange } = params();
        store.selectionChangeHandlers.set(symbol, onChange);
        return () => {
            store.selectionChangeHandlers.delete(symbol);
        };
    });
}
