import { useSvelteFlowStore } from '../store/index.js';

export function useNodesInitialized(): { current: boolean } {
  const store = useSvelteFlowStore();
  return {
    get current() {
      return store.nodesInitialized;
    },
  };
}

export function useViewportInitialized(): { current: boolean } {
  const store = useSvelteFlowStore();
  return {
    get current() {
      return store.viewportInitialized;
    },
  };
}

export function useInitialized(): { current: boolean } {
  const store = useSvelteFlowStore();
  return {
    get current() {
      return store.nodesInitialized && store.viewportInitialized;
    },
  };
}
