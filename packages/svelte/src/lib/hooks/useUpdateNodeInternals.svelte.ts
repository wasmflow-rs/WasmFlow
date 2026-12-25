import { getNodeIdContext, useSvelteFlowStore, type InternalNodeUpdate } from '../store/index.js';

export function useUpdateNodeInternals(): (nodeId?: string | string[]) => void {
  const store = useSvelteFlowStore();
  const contextNodeId = getNodeIdContext();

  return (id?: string | string[]) => {
    if (!id && !contextNodeId) {
      throw new Error('When using outside of a node, you must provide an id.');
    }
    const updateIds = id ? (Array.isArray(id) ? id : [id]) : [contextNodeId as string];
    const updates = new Map<string, InternalNodeUpdate>();

    for (const updateId of updateIds) {
      const nodeElement = store.domNode?.querySelector(
        `.wasm-flow__node[data-id="${updateId}"]`,
      ) as HTMLElement | null;
      if (nodeElement) {
        updates.set(updateId, { id: updateId, nodeElement, force: true });
      }
    }

    if (updates.size > 0) {
      if (typeof requestAnimationFrame !== 'undefined') {
        requestAnimationFrame(() => store.updateNodeInternals(updates));
      } else {
        store.updateNodeInternals(updates);
      }
    }
  };
}
