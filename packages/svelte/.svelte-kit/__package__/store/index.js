import { getContext, setContext } from 'svelte';
export const storeContextKey = Symbol('wasmflow-svelte-store');
export const key = storeContextKey;
export function setStoreContext(ctx) {
    setContext(storeContextKey, ctx);
}
export function getStoreContext() {
    return getContext(storeContextKey);
}
export function useSvelteFlowStore() {
    const ctx = getStoreContext();
    if (!ctx) {
        throw new Error('Seems like you have not used SvelteFlowProvider or SvelteFlow as an ancestor. Please wrap your component inside <SvelteFlowProvider> or <SvelteFlow>.');
    }
    return ctx.getStore();
}
export { createSvelteFlowStore, idleConnection } from './create-store.svelte.js';
export { getNodeIdContext, setNodeIdContext, getEdgeIdContext, setEdgeIdContext, } from './context.js';
