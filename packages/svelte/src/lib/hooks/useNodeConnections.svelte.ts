import type { HandleType, NodeConnection } from '@wasmflow-rs/system';
import { getNodeIdContext, useSvelteFlowStore } from '../store/index.js';
import { areConnectionMapsEqual, handleConnectionChange } from '../utils/index.js';

export type UseNodeConnectionsParams = {
  id?: string;
  handleType?: HandleType;
  handleId?: string | null;
  onConnect?: (connections: NodeConnection[]) => void;
  onDisconnect?: (connections: NodeConnection[]) => void;
};

type ConnectionMap = Map<string, NodeConnection>;

function toConnectionMap(list: NodeConnection[]): ConnectionMap {
  const map: ConnectionMap = new Map();
  for (const conn of list) {
    map.set(`${conn.edgeId}-${conn.source}-${conn.sourceHandle ?? ''}-${conn.target}-${conn.targetHandle ?? ''}`, conn);
  }
  return map;
}

export function useNodeConnections(
  params: () => UseNodeConnectionsParams = () => ({}),
): { current: NodeConnection[] } {
  const store = useSvelteFlowStore();
  const contextNodeId = getNodeIdContext();

  let prevMap: ConnectionMap = new Map();
  let nextMap: ConnectionMap = new Map();
  let connectionsArray: NodeConnection[] = [];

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
