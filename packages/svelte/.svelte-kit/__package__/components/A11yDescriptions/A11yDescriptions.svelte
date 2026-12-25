<script lang="ts">
  import { useSvelteFlowStore } from '../../store/index.js';

  const store = useSvelteFlowStore();
</script>

<div
  id={`wasm-flow__node-desc-${store.flowId}`}
  style="display: none;"
>
  {store.disableKeyboardA11y
    ? store.ariaLabelConfig['node.a11yDescription.keyboardDisabled']
    : store.ariaLabelConfig['node.a11yDescription.default']}
</div>
<div
  id={`wasm-flow__edge-desc-${store.flowId}`}
  style="display: none;"
>
  {store.ariaLabelConfig['edge.a11yDescription.default']}
</div>
{#if !store.disableKeyboardA11y}
  <div
    id={`wasm-flow__aria-live-${store.flowId}`}
    aria-live="assertive"
    aria-atomic="true"
    style="position: absolute; width: 1px; height: 1px; margin: -1px; border: 0; padding: 0; overflow: hidden; clip: rect(0px, 0px, 0px, 0px); clip-path: inset(100%);"
  >
    {store.ariaLiveMessage}
  </div>
{/if}
