import { injectFlowContext, VueFlowStateKey } from '../context';
import type { Edge, Node, VueFlowState } from '../types';
import { ErrorCode, VueFlowError } from '../utils/errors';

export function useVueFlowStore<NodeType extends Node = Node, EdgeType extends Edge = Edge>(): VueFlowState<NodeType, EdgeType> {
  const state = injectFlowContext<VueFlowState<NodeType, EdgeType>>(VueFlowStateKey);

  if (!state) {
    throw new VueFlowError(ErrorCode.USE_VUE_FLOW_OUTSIDE_PROVIDER);
  }

  return state;
}
