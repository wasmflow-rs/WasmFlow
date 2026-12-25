<script lang="ts">
  import { useSvelteFlowStore, type SvelteFlowStore } from '../../lib/index.js';

  let { providerReady }: { providerReady: (store: SvelteFlowStore) => void } = $props();
  const store = useSvelteFlowStore();

  $effect(() => {
    providerReady(store);
  });
</script>
