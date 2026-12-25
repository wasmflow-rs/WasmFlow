import type { DistributivePick, Edge } from '../types/index.js';
import { useSvelteFlowStore } from '../store/index.js';
import { getElementsData, shallowElementData } from '../utils/index.js';

export function useEdgesData<EdgeType extends Edge = Edge>(
  params: () => { edgeIds: string | null | undefined },
): { current: DistributivePick<EdgeType, 'id' | 'data' | 'type'> | null };
export function useEdgesData<EdgeType extends Edge = Edge>(
  params: () => { edgeIds: string[] },
): { current: DistributivePick<EdgeType, 'id' | 'data' | 'type'>[] };
export function useEdgesData(params: () => { edgeIds: string | string[] | null | undefined }) {
  const store = useSvelteFlowStore();
  let prevEdgesData: unknown = null;
  let initialRun = true;

  const edgeData = $derived.by(() => {
    void store.edges;
    const { edgeIds } = params();
    const nextEdgesData = getElementsData(edgeIds, (id) => store.edgeLookup.get(id));
    if (!shallowElementData(nextEdgesData, prevEdgesData) || initialRun) {
      prevEdgesData = nextEdgesData;
      initialRun = false;
    }
    return prevEdgesData;
  });

  return {
    get current() {
      return edgeData;
    },
  };
}
