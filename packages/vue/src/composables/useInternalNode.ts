import { computed, toValue, type ComputedRef, type MaybeRefOrGetter } from 'vue';
import type { InternalNode, Node } from '../types';
import { useNodeId } from './useNodeId';
import { useVueFlow } from './useVueFlow';

export function useInternalNode<NodeType extends Node = Node>(
  id?: MaybeRefOrGetter<string | undefined>,
): ComputedRef<InternalNode<NodeType> | undefined> {
  const contextNodeId = useNodeId();
  const { getInternalNode } = useVueFlow<NodeType>();

  return computed(() => getInternalNode(toValue(id) ?? contextNodeId ?? ''));
}
