import {
  addEdge as addEdgeSystem,
  createDevWarn,
  reconnectEdge as reconnectEdgeSystem,
  type Connection,
  type EdgeBase,
  type OnError,
} from '@wasmflow-rs/system';

const defaultOnError = createDevWarn('WasmFlow', 'https://reactflow.dev/');

export type AddEdgeOptions = {
  onError?: OnError;
};

export type ReconnectEdgeOptions = {
  shouldReplaceId?: boolean;
  onError?: OnError;
};

export function addEdge<EdgeType extends EdgeBase>(
  edgeParams: EdgeType | Connection,
  edges: EdgeType[],
  options: AddEdgeOptions = {},
): EdgeType[] {
  return addEdgeSystem(edgeParams, edges, {
    ...options,
    onError: options.onError ?? defaultOnError,
  });
}

export function reconnectEdge<EdgeType extends EdgeBase>(
  oldEdge: EdgeType,
  newConnection: Connection,
  edges: EdgeType[],
  options: ReconnectEdgeOptions = { shouldReplaceId: true },
): EdgeType[] {
  return reconnectEdgeSystem(oldEdge, newConnection, edges, {
    ...options,
    onError: options.onError ?? defaultOnError,
  });
}
