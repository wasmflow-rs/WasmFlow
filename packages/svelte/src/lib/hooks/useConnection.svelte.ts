import type { ConnectionState } from '@wasmflow-rs/system';
import { useSvelteFlowStore } from '../store/index.js';

export function useConnection(): { current: ConnectionState } {
  const store = useSvelteFlowStore();
  return {
    get current() {
      return store.connection;
    },
  };
}
