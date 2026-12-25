import type { DistributivePick, Node } from '../types/index.js';
import { useSvelteFlowStore } from '../store/index.js';
import { getElementsData, shallowElementData } from '../utils/index.js';

export function useNodesData<NodeType extends Node = Node>(
  params: () => { nodeIds: string | null | undefined },
): { current: DistributivePick<NodeType, 'id' | 'data' | 'type'> | null };
export function useNodesData<NodeType extends Node = Node>(
  params: () => { nodeIds: string[] },
): { current: DistributivePick<NodeType, 'id' | 'data' | 'type'>[] };
export function useNodesData(params: () => { nodeIds: string | string[] | null | undefined }) {
  const store = useSvelteFlowStore();
  let prevNodesData: unknown = null;
  let initialRun = true;

  const nodeData = $derived.by(() => {
    void store.nodes;
    const { nodeIds } = params();
    const nextNodesData = getElementsData(
      nodeIds,
      (id) => store.nodeLookup.get(id)?.internals.userNode,
    );
    if (!shallowElementData(nextNodesData, prevNodesData) || initialRun) {
      prevNodesData = nextNodesData;
      initialRun = false;
    }
    return prevNodesData;
  });

  return {
    get current() {
      return nodeData;
    },
  };
}
