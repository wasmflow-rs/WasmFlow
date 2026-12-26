import type { HandleType, NodeConnection } from '@wasmflow-rs/system';
import { computed, shallowRef, toValue, watch, type ComputedRef, type MaybeRefOrGetter } from 'vue';
import { ErrorCode, VueFlowError } from '../utils/errors';
import { areConnectionMapsEqual, getConnectionLookupKey, handleConnectionChange } from '../utils/system-helpers';
import { useNodeId } from './useNodeId';
import { useVueFlow } from './useVueFlow';
import { useVueFlowStore } from './useVueFlowStore';

export type UseNodeConnectionsParams = {
  id?: MaybeRefOrGetter<string | null | undefined>;
  onConnect?: (connections: NodeConnection[]) => void;
  onDisconnect?: (connections: NodeConnection[]) => void;
} & (
  | {
      handleType: MaybeRefOrGetter<HandleType | null | undefined>;
      handleId?: MaybeRefOrGetter<string | null | undefined>;
    }
  | { handleType?: MaybeRefOrGetter<HandleType | null | undefined>; handleId?: never }
);

export function useNodeConnections(params: UseNodeConnectionsParams = {}): ComputedRef<NodeConnection[]> {
  const { handleType, handleId, id, onConnect, onDisconnect } = params;

  const { emits } = useVueFlow();
  const store = useVueFlowStore();
  const nodeId = useNodeId();

  if (!(toValue(id) ?? nodeId)) {
    emits.error.trigger(new VueFlowError(ErrorCode.NODE_CONNECTIONS_MISSING_ID));
  }

  const prevConnections = shallowRef<Map<string, NodeConnection> | null>(null);
  const connections = shallowRef<Map<string, NodeConnection>>();

  const lookupKey = computed(() =>
    getConnectionLookupKey(`${toValue(id) ?? nodeId}`, toValue(handleType), toValue(handleId)),
  );

  watch(
    () => store.connectionLookup.get(lookupKey.value),
    (nextConnections) => {
      if (areConnectionMapsEqual(connections.value, nextConnections)) {
        return;
      }
      connections.value = nextConnections ? new Map(nextConnections) : undefined;
    },
    { immediate: true },
  );

  watch(
    connections,
    (currentConnections) => {
      const conns = currentConnections ?? new Map<string, NodeConnection>();
      if (prevConnections.value && prevConnections.value !== conns) {
        handleConnectionChange(prevConnections.value, conns, onDisconnect);
        handleConnectionChange(conns, prevConnections.value, onConnect);
      }
      prevConnections.value = conns;
    },
    { immediate: true },
  );

  return computed(() => {
    if (!connections.value) {
      return [];
    }
    return Array.from(connections.value.values());
  });
}
