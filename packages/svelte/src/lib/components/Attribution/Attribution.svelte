<script lang="ts">
  import Panel from '../../container/Panel/Panel.svelte';
  import type { AttributionProps } from './types.js';

  let { proOptions, position = 'bottom-right' }: AttributionProps = $props();
</script>

{#if !proOptions?.hideAttribution}
  <Panel {position} class="wasm-flow__attribution" data-message="WasmFlow Svelte">
    <a href="https://github.com/xyflow/xyflow" target="_blank" rel="noopener noreferrer" aria-label="WasmFlow attribution">
      WasmFlow
    </a>
  </Panel>
{/if}
