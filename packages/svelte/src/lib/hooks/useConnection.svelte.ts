import type { ConnectionState } from '@wasmflow/system';
import { useSvelteFlowStore } from '../store/index.js';

export function useConnection(): { current: ConnectionState } {
  const store = useSvelteFlowStore();
  return {
    get current() {
      return store.connection;
    },
  };
}
