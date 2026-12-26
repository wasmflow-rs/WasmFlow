<script lang="ts">
  import { MarkerType, type MarkerProps } from '@wasmflow-rs/system';

  let {
    id,
    type,
    color = 'none',
    width = 12.5,
    height = 12.5,
    markerUnits = 'strokeWidth',
    orient = 'auto-start-reverse',
    strokeWidth = 1,
  }: MarkerProps = $props();
</script>

<marker
  class="wasm-flow__arrowhead"
  {id}
  markerWidth={width}
  markerHeight={height}
  viewBox="-10 -10 20 20"
  {markerUnits}
  {orient}
  refX="0"
  refY="0"
>
  {#if type === MarkerType.ArrowClosed}
    <polyline
      class="arrowclosed"
      style={color ? `stroke: ${color}; fill: ${color};` : undefined}
      stroke-linecap="round"
      stroke-linejoin="round"
      stroke-width={strokeWidth}
      points="-5,-4 0,0 -5,4 -5,-4"
    />
  {:else if type === MarkerType.Arrow}
    <polyline
      style={color ? `stroke: ${color};` : undefined}
      stroke-linecap="round"
      stroke-linejoin="round"
      stroke-width={strokeWidth}
      fill="none"
      points="-5,-4 0,0 -5,4"
    />
  {/if}
</marker>
