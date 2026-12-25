import type { Edge, Node, VueFlowInstance, VueFlowProps } from '../types';
import { useCreateVueFlow } from './useCreateVueFlow';

export function setupVueFlow<NodeType extends Node = Node, EdgeType extends Edge = Edge>(
  options?: VueFlowProps<NodeType, EdgeType>,
): VueFlowInstance<NodeType, EdgeType> {
  return useCreateVueFlow<NodeType, EdgeType>(options).instance;
}
