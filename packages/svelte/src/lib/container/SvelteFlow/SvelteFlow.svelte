<script lang="ts">
  import { onDestroy } from 'svelte';
  import {
    createSvelteFlowStore,
    getStoreContext,
    setStoreContext,
  } from '../../store/index.js';
  import type { ProviderContext } from '../../store/types.js';
  import SvelteFlowInner from './SvelteFlowInner.svelte';
  import type { SvelteFlowProps } from './types.js';

  let {
    nodes = $bindable([]),
    edges = $bindable([]),
    viewport = $bindable(),
    ...rest
  }: SvelteFlowProps = $props();

  const existingCtx = getStoreContext() as ProviderContext | undefined;
  // svelte-ignore state_referenced_locally
  const store = createSvelteFlowStore({
    id: rest.id,
    initialNodes: nodes,
    initialEdges: edges,
    initialViewport: rest.initialViewport,
  });

  if (existingCtx?.provider && typeof existingCtx.setStore === 'function') {
    existingCtx.setStore(store);
  } else {
    setStoreContext({
      provider: false,
      getStore: () => store,
    });
  }

  onDestroy(() => {
    if (existingCtx?.provider && typeof existingCtx.setStore === 'function') {
      existingCtx.setStore(null);
    }
    store.destroy();
  });
</script>

<SvelteFlowInner bind:nodes bind:edges bind:viewport {...rest} />
