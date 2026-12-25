import { addEdge as addEdgeSystem, reconnectEdge as reconnectEdgeSystem, } from '@wasmflow/system';
const defaultOnError = (_id, message) => {
    if (typeof console !== 'undefined') {
        console.warn(`[WasmFlow Svelte] ${message}`);
    }
};
export function addEdge(edgeParams, edges, options = {}) {
    return addEdgeSystem(edgeParams, edges, {
        ...options,
        onError: options.onError ?? defaultOnError,
    });
}
export function reconnectEdge(oldEdge, newConnection, edges, options = {}) {
    return reconnectEdgeSystem(oldEdge, newConnection, edges, {
        ...options,
        onError: options.onError ?? defaultOnError,
    });
}
