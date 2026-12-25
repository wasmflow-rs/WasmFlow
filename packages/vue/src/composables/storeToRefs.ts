import { toRefs, type ToRefs } from 'vue';
import type { Edge, Node, VueFlowState } from '../types';

export function storeToRefs<NodeType extends Node = Node, EdgeType extends Edge = Edge>(
  store: VueFlowState<NodeType, EdgeType>,
): ToRefs<VueFlowState<NodeType, EdgeType>> {
  return toRefs(store);
}
