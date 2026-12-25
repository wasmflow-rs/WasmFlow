import { useSvelteFlowStore } from '../store/index.js';
import type { InternalNode, Node } from '../types/index.js';

export function useInternalNode<NodeType extends Node = Node>(
  params: () => { id: string },
): { current: InternalNode<NodeType> | undefined } {
  const store = useSvelteFlowStore<NodeType>();
  const node = $derived.by(() => {
    void store.nodes;
    void store.internalNodes;
    const { id } = params();
    return store.nodeLookup.get(id);
  });

  return {
    get current() {
      return node;
    },
  };
}
