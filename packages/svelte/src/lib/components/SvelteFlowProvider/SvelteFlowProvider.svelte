<script lang="ts">
  import { createSvelteFlowStore, setStoreContext } from '../../store/index.js';
  import type { SvelteFlowStore } from '../../store/types.js';
  import type { SvelteFlowProviderProps } from './types.js';

  let { children }: SvelteFlowProviderProps = $props();

  let providedStore = $state.raw<SvelteFlowStore | null>(null);
  let fallbackStore: SvelteFlowStore | null = null;

  setStoreContext({
    provider: true,
    getStore() {
      if (providedStore) return providedStore;
      if (!fallbackStore) {
        fallbackStore = createSvelteFlowStore();
      }
      return fallbackStore;
    },
    setStore(nextStore: SvelteFlowStore | null) {
      providedStore = nextStore;
    },
  });
</script>

{@render children?.()}
