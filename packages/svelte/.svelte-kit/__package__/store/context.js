import { getContext, setContext } from 'svelte';
const NODE_ID_CONTEXT = Symbol('wasmflow-node-id');
const EDGE_ID_CONTEXT = Symbol('wasmflow-edge-id');
export function setNodeIdContext(id) {
    setContext(NODE_ID_CONTEXT, id);
}
export function getNodeIdContext() {
    return getContext(NODE_ID_CONTEXT);
}
export function setEdgeIdContext(id) {
    setContext(EDGE_ID_CONTEXT, id);
}
export function getEdgeIdContext() {
    return getContext(EDGE_ID_CONTEXT);
}
