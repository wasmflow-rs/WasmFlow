import { useSvelteFlowStore } from '../store/index.js';
import { getElementsData, shallowElementData } from '../utils/index.js';
export function useEdgesData(params) {
    const store = useSvelteFlowStore();
    let prevEdgesData = null;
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
