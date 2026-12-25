import { useSvelteFlowStore } from '../store/index.js';
import { getElementsData, shallowElementData } from '../utils/index.js';
export function useNodesData(params) {
    const store = useSvelteFlowStore();
    let prevNodesData = null;
    let initialRun = true;
    const nodeData = $derived.by(() => {
        void store.nodes;
        const { nodeIds } = params();
        const nextNodesData = getElementsData(nodeIds, (id) => store.nodeLookup.get(id)?.internals.userNode);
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
