import { getNodeIdContext, useSvelteFlowStore } from '../store/index.js';
export function useUpdateNodeInternals() {
    const store = useSvelteFlowStore();
    const contextNodeId = getNodeIdContext();
    return (id) => {
        if (!id && !contextNodeId) {
            throw new Error('When using outside of a node, you must provide an id.');
        }
        const updateIds = id ? (Array.isArray(id) ? id : [id]) : [contextNodeId];
        const updates = new Map();
        for (const updateId of updateIds) {
            const nodeElement = store.domNode?.querySelector(`.wasm-flow__node[data-id="${updateId}"]`);
            if (nodeElement) {
                updates.set(updateId, { id: updateId, nodeElement, force: true });
            }
        }
        if (updates.size > 0) {
            if (typeof requestAnimationFrame !== 'undefined') {
                requestAnimationFrame(() => store.updateNodeInternals(updates));
            }
            else {
                store.updateNodeInternals(updates);
            }
        }
    };
}
