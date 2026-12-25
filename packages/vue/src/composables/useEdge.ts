import { computed, inject, shallowRef } from 'vue';
import { EdgeId, EdgeRef } from '../context';
import type { Edge, Node } from '../types';
import { ErrorCode, VueFlowError } from '../utils/errors';
import { useVueFlow } from './useVueFlow';

export function useEdge<EdgeType extends Edge = Edge>(id?: string) {
  const edgeId = id ?? inject(EdgeId, '');
  const edgeEl = inject(EdgeRef, shallowRef<SVGElement | null>(null));

  const { getEdge, emits } = useVueFlow<Node, EdgeType>();
  const edge = computed(() => getEdge(edgeId));

  if (!edge.value) {
    emits.error.trigger(new VueFlowError(ErrorCode.EDGE_NOT_FOUND, edgeId));
  }

  return {
    id: edgeId,
    edge,
    edgeEl,
  };
}
