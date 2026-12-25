import { createContext, useContext } from 'react';
import type { WasmFlowStore } from './store';
import type { Edge, Node } from './types';

export const StoreContext = createContext<WasmFlowStore<any, any> | null>(null);
export const NodeIdContext = createContext<string | null>(null);

export function useStoreApi<NodeType extends Node = Node, EdgeType extends Edge = Edge>(): WasmFlowStore<
  NodeType,
  EdgeType
> {
  const store = useContext(StoreContext);
  if (!store) {
    throw new Error('WasmFlow: Missing <WasmFlowProvider /> or <WasmFlow /> ancestor (error #001).');
  }
  return store as WasmFlowStore<NodeType, EdgeType>;
}

export function useNodeId(): string | null {
  return useContext(NodeIdContext);
}
