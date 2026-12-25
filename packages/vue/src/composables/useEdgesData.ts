import { computed, toValue, type ComputedRef, type MaybeRefOrGetter } from 'vue';
import type { DistributivePick, Edge } from '../types';
import { warn } from '../utils/log';
import { getElementsData, shallowElementData } from '../utils/system-helpers';
import { useVueFlow } from './useVueFlow';

type EdgeData<EdgeType extends Edge = Edge> = DistributivePick<EdgeType, 'id' | 'type' | 'data'>;

export function useEdgesData<EdgeType extends Edge = Edge>(
  edgeId: MaybeRefOrGetter<string>,
): ComputedRef<EdgeData<EdgeType> | null>;
export function useEdgesData<EdgeType extends Edge = Edge>(
  edgeIds: MaybeRefOrGetter<string[]>,
): ComputedRef<EdgeData<EdgeType>[]>;
export function useEdgesData(edgeIds: MaybeRefOrGetter<string | string[]>): any {
  const { getEdge } = useVueFlow();

  return computed<EdgeData | EdgeData[] | null>({
    get(prev) {
      const next = getElementsData(toValue(edgeIds), getEdge) as EdgeData | EdgeData[] | null;
      return prev !== undefined && prev !== null && shallowElementData(next, prev) ? prev : next;
    },
    set() {
      warn('You are trying to set edge data via useEdgesData. This is not supported.');
    },
  });
}
