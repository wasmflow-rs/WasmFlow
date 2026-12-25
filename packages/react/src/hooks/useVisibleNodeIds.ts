import { useNodesStore, useShallow } from './storeHooks';

/**
 * Returns the list of node IDs to render, respecting `onlyRenderVisible`.
 */
export function useVisibleNodeIds(onlyRenderVisible: boolean): string[] {
  return useNodesStore(
    useShallow((s) => (onlyRenderVisible ? s.visibleNodeIds : s.nodes.map((n) => n.id))),
  );
}
