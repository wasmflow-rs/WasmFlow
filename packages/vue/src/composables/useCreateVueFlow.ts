import { onScopeDispose, provide } from 'vue';
import { VueFlow, VueFlowStateKey } from '../context';
import { createVueFlowStore } from '../store';
import type { Edge, Node, VueFlowInstance, VueFlowProps, VueFlowState } from '../types';

export function useCreateVueFlow<NodeType extends Node = Node, EdgeType extends Edge = Edge>(
  options?: VueFlowProps<NodeType, EdgeType>,
): {
  state: VueFlowState<NodeType, EdgeType>;
  instance: VueFlowInstance<NodeType, EdgeType>;
} {
  const { state, instance } = createVueFlowStore<NodeType, EdgeType>(options);

  provide(VueFlow, instance as unknown as VueFlowInstance);
  provide(VueFlowStateKey, state as unknown as VueFlowState);

  onScopeDispose(() => {
    instance.destroy();
  });

  return { state, instance };
}
