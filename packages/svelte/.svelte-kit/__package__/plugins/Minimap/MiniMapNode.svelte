<script lang="ts">
  import type { MiniMapNodeProps } from './types.js';

  let {
    id,
    x = 0,
    y = 0,
    width = 0,
    height = 0,
    borderRadius = 5,
    class: className,
    color,
    shapeRendering,
    strokeColor,
    strokeWidth = 2,
    selected = false,
  }: MiniMapNodeProps = $props();
</script>

<rect
  class={['wasm-flow__minimap-node', { selected }, className]}
  {x}
  {y}
  rx={borderRadius}
  ry={borderRadius}
  {width}
  {height}
  fill={color}
  stroke={strokeColor}
  stroke-width={strokeWidth}
  shape-rendering={shapeRendering}
  data-id={id}
/>
