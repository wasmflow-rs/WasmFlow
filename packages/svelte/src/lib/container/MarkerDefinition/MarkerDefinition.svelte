<script lang="ts">
  import { createMarkerIds } from '@wasmflow-rs/system';
  import { useSvelteFlowStore } from '../../store/index.js';
  import { toEngineEdge } from '../../utils/index.js';
  import Marker from './Marker.svelte';

  const store = useSvelteFlowStore();

  const markers = $derived(
    createMarkerIds(store.edges.map(toEngineEdge), {
      id: store.flowId,
      defaultColor: store.defaultMarkerColor,
      defaultMarkerStart: store.defaultEdgeOptions?.markerStart,
      defaultMarkerEnd: store.defaultEdgeOptions?.markerEnd,
    }),
  );
</script>

{#if markers.length > 0}
  <svg class="wasm-flow__marker" aria-hidden="true">
    <defs>
      {#each markers as marker (marker.id)}
        <Marker {...marker} />
      {/each}
    </defs>
  </svg>
{/if}
