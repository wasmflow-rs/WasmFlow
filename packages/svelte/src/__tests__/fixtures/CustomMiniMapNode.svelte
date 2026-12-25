<script lang="ts">
  import type { MiniMapNodeProps } from '../../lib/index.js';

  let { id, x = 0, y = 0, width = 0, height = 0, selected = false }: MiniMapNodeProps = $props();
</script>

<rect
  class={['wasm-flow__minimap-node', 'custom-mm-node', { selected }]}
  {x}
  {y}
  {width}
  {height}
  data-id={id}
  data-testid={`mm-custom-${id}`}
/>
