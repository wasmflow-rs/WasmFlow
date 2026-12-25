import { useEdgesStore, useShallow } from './storeHooks';

/**
 * Returns the list of edge IDs to render, respecting `onlyRenderVisible`.
 */
export function useVisibleEdgeIds(onlyRenderVisible: boolean): string[] {
  return useEdgesStore(
    useShallow((s) => (onlyRenderVisible ? s.visibleEdgeIds : s.edges.map((e) => e.id))),
  );
}
