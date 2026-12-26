import { getConnectedEdges } from '@wasmflow-rs/system';
import { computed, inject, shallowRef, toValue, type MaybeRefOrGetter } from 'vue';
import { NodeRef } from '../context';
import type { Node } from '../types';
import { ErrorCode, VueFlowError } from '../utils/errors';
import { useNodeId } from './useNodeId';
import { useVueFlow } from './useVueFlow';
import { useVueFlowStore } from './useVueFlowStore';

export function useNode<NodeType extends Node = Node>(id?: MaybeRefOrGetter<string | undefined>) {
  const contextNodeId = useNodeId();
  const nodeEl = inject(NodeRef, shallowRef<HTMLDivElement | null>(null));

  const { getNode, emits } = useVueFlow<NodeType>();
  const store = useVueFlowStore<NodeType>();

  const nodeId = toValue(id) ?? contextNodeId ?? '';
  const node = computed(() => getNode(toValue(id) ?? contextNodeId ?? ''));

  if (!node.value) {
    emits.error.trigger(new VueFlowError(ErrorCode.NODE_NOT_FOUND, nodeId));
  }

  return {
    id: nodeId,
    nodeEl,
    node,
    parentNode: computed(() => (node.value ? getNode(node.value.parentId) : undefined)),
    connectedEdges: computed(() =>
      node.value ? (getConnectedEdges([node.value as any], store.edges as any) as any[]) : [],
    ),
  };
}
