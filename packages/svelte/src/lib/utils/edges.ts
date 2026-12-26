import {
  addEdge as addEdgeSystem,
  reconnectEdge as reconnectEdgeSystem,
  type Connection,
  type EdgeBase,
  type OnError,
} from '@wasmflow-rs/system';
import type { Edge } from '../types/edges.js';

const defaultOnError: OnError = (_id, message) => {
  if (typeof console !== 'undefined') {
    console.warn(`[WasmFlow Svelte] ${message}`);
  }
};

export function addEdge<EdgeType extends Edge | EdgeBase = Edge>(
  edgeParams: EdgeType | Connection,
  edges: EdgeType[],
  options: { onError?: OnError } = {},
): EdgeType[] {
  return addEdgeSystem(
    edgeParams as EdgeBase | Connection,
    edges as EdgeBase[],
    {
      ...options,
      onError: options.onError ?? defaultOnError,
    },
  ) as EdgeType[];
}

export function reconnectEdge<EdgeType extends Edge | EdgeBase = Edge>(
  oldEdge: EdgeType,
  newConnection: Connection,
  edges: EdgeType[],
  options: { shouldReplaceId?: boolean; onError?: OnError } = {},
): EdgeType[] {
  return reconnectEdgeSystem(
    oldEdge as EdgeBase,
    newConnection,
    edges as EdgeBase[],
    {
      ...options,
      onError: options.onError ?? defaultOnError,
    },
  ) as EdgeType[];
}
