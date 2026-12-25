import { getNodeIdContext, useSvelteFlowStore } from '../store/index.js';
import { areConnectionMapsEqual, handleConnectionChange } from '../utils/index.js';
function toConnectionMap(list) {
    const map = new Map();
    for (const conn of list) {
        map.set(`${conn.edgeId}-${conn.source}-${conn.sourceHandle ?? ''}-${conn.target}-${conn.targetHandle ?? ''}`, conn);
    }
    return map;
}
export function useNodeConnections(params = () => ({})) {
    const store = useSvelteFlowStore();
    const contextNodeId = getNodeIdContext();
    let prevMap = new Map();
    let nextMap = new Map();
    let connectionsArray = [];
    const connections = $derived.by(() => {
        void store.edges;
        const { id, handleType, handleId } = params();
        const nodeId = id ?? contextNodeId;
        if (!nodeId) {
            return [];
        }
        const list = store.getNodeConnections({ nodeId, type: handleType, handleId: handleId ?? null });
        const incoming = toConnectionMap(list);
        if (!areConnectionMapsEqual(incoming, nextMap)) {
            prevMap = nextMap;
            nextMap = incoming;
            connectionsArray = list;
        }
        return connectionsArray;
    });
    $effect(() => {
        const { onConnect, onDisconnect } = params();
        if (onConnect) {
            void connections;
            handleConnectionChange(nextMap, prevMap, onConnect);
        }
        if (onDisconnect) {
            void connections;
            handleConnectionChange(prevMap, nextMap, onDisconnect);
        }
    });
    return {
        get current() {
            return connections;
        },
    };
}
