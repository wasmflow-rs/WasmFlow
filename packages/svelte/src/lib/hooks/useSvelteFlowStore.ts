import { useSvelteFlowStore as getStore } from '../store/index.js';
import type { Edge, Node } from '../types/index.js';
import type { SvelteFlowStore } from '../store/types.js';

export function useSvelteFlowStore<
  NodeType extends Node = Node,
  EdgeType extends Edge = Edge,
>(): SvelteFlowStore<NodeType, EdgeType> {
  return getStore<NodeType, EdgeType>();
}
