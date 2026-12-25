<script lang="ts">
  import { useSvelteFlowStore } from '../../store/index.js';

  const store = useSvelteFlowStore();
</script>

{#if store.userSelectionActive && store.selectionRect}
  <div
    class="wasm-flow__selection wasm-flow__container"
    style={`width: ${store.selectionRect.width}px; height: ${store.selectionRect.height}px; transform: translate(${store.selectionRect.x}px, ${store.selectionRect.y}px);`}
  ></div>
{/if}
