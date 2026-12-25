import { computed, type ComputedRef } from 'vue';
import { areNodesInitialized } from '../utils/graph';
import { useVueFlowStore } from './useVueFlowStore';

export interface UseNodesInitializedOptions {
  includeHiddenNodes?: boolean;
}

export function useNodesInitialized(
  options: UseNodesInitializedOptions = { includeHiddenNodes: false },
): ComputedRef<boolean> {
  const store = useVueFlowStore();

  return computed(() => areNodesInitialized(store.nodeLookup, options.includeHiddenNodes));
}
