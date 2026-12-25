import { computed, toValue, type ComputedRef, type MaybeRefOrGetter } from 'vue';
import type { DistributivePick, InternalNode, Node } from '../types';
import { warn } from '../utils/log';
import { getElementsData, shallowElementData } from '../utils/system-helpers';
import { useVueFlow } from './useVueFlow';

type NodeData<NodeType extends Node = InternalNode> = DistributivePick<NodeType, 'id' | 'type' | 'data'>;

export function useNodesData<NodeType extends Node = InternalNode>(
  nodeId: MaybeRefOrGetter<string>,
): ComputedRef<NodeData<NodeType> | null>;
export function useNodesData<NodeType extends Node = InternalNode>(
  nodeIds: MaybeRefOrGetter<string[]>,
): ComputedRef<NodeData<NodeType>[]>;
export function useNodesData(nodeIds: MaybeRefOrGetter<string | string[]>): any {
  const { getNode } = useVueFlow();

  return computed<NodeData<Node> | NodeData<Node>[] | null>({
    get(prev) {
      const next = getElementsData(toValue(nodeIds), getNode) as NodeData<Node> | NodeData<Node>[] | null;
      return prev != null && shallowElementData(next, prev) ? prev : next;
    },
    set() {
      warn('You are trying to set node data via useNodesData. This is not supported.');
    },
  });
}
