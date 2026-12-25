import type { Edge, Node, OnSelectionChange } from '../types/index.js';
import { useSvelteFlowStore } from './useSvelteFlowStore.js';

export function useOnSelectionChange<NodeType extends Node = Node, EdgeType extends Edge = Edge>(
  params: () => { onChange: OnSelectionChange<NodeType, EdgeType> },
): void {
  const store = useSvelteFlowStore<NodeType, EdgeType>();
  const symbol = Symbol();

  $effect(() => {
    const { onChange } = params();
    store.selectionChangeHandlers.set(symbol, onChange);

    return () => {
      store.selectionChangeHandlers.delete(symbol);
    };
  });
}
