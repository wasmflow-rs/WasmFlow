import { computed } from 'vue';
import type { HandleType } from '@wasmflow-rs/system';
import type { VueFlowState } from '../types';

export function handleKey(nodeId: string, handleId: string | null | undefined, type: HandleType): string {
  return `${nodeId}-${handleId ?? null}-${type}`;
}

export function useConnectionSignals(store: VueFlowState<any, any>) {
  const from = computed(() => (store.connection.inProgress ? store.connection.fromHandle : null));
  const clickFrom = computed(() => store.connectionClickStartHandle);
  const toKey = computed(() => {
    if (!store.connection.inProgress || !store.connection.toHandle) {
      return null;
    }
    const h = store.connection.toHandle;
    return handleKey(h.nodeId, h.id, h.type);
  });
  const isValid = computed(() => (store.connection.inProgress ? Boolean(store.connection.isValid) : false));

  return {
    from,
    clickFrom,
    toKey,
    isValid,
  };
}
