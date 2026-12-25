import { getContext, setContext } from 'svelte';

const NODE_ID_CONTEXT = Symbol('wasmflow-node-id');
const EDGE_ID_CONTEXT = Symbol('wasmflow-edge-id');

export function setNodeIdContext(id: string): void {
  setContext(NODE_ID_CONTEXT, id);
}

export function getNodeIdContext(): string | undefined {
  return getContext<string | undefined>(NODE_ID_CONTEXT);
}

export function setEdgeIdContext(id: string): void {
  setContext(EDGE_ID_CONTEXT, id);
}

export function getEdgeIdContext(): string | undefined {
  return getContext<string | undefined>(EDGE_ID_CONTEXT);
}
