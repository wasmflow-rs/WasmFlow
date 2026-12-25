import { injectFlowContext, VueFlow } from '../context';
import type { Edge, Node, VueFlowInstance } from '../types';
import { ErrorCode, VueFlowError } from '../utils/errors';

export function useVueFlow<NodeType extends Node = Node, EdgeType extends Edge = Edge>(): VueFlowInstance<NodeType, EdgeType> {
  const instance = injectFlowContext<VueFlowInstance<NodeType, EdgeType>>(VueFlow);

  if (!instance) {
    throw new VueFlowError(ErrorCode.USE_VUE_FLOW_OUTSIDE_PROVIDER);
  }

  return instance;
}
