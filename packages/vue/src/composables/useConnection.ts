import { pointToRendererPoint } from '@wasmflow-rs/system';
import { computed, type ComputedRef } from 'vue';
import type { InternalNode, Node, VueConnectionState } from '../types';
import { storeToRefs } from './storeToRefs';
import { useVueFlowStore } from './useVueFlowStore';

export function useConnection<NodeType extends Node = Node>(): ComputedRef<VueConnectionState<InternalNode<NodeType>>> {
  const { connection, transform } = storeToRefs(useVueFlowStore<NodeType>());

  return computed<VueConnectionState<InternalNode<NodeType>>>(() => {
    const current = connection.value;

    if (!current.inProgress) {
      return current;
    }

    return {
      ...current,
      to: pointToRendererPoint(current.to, [transform.value[0], transform.value[1], transform.value[2]]),
    };
  });
}
