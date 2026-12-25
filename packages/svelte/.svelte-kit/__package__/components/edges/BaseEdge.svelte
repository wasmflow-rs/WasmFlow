<script lang="ts">
  import EdgeLabel from '../EdgeLabel/EdgeLabel.svelte';
  import type { BaseEdgeProps } from '../../types/index.js';

  let {
    id,
    path,
    labelX,
    labelY,
    label,
    labelStyle,
    markerStart,
    markerEnd,
    interactionWidth = 20,
    style,
    class: className,
    ...rest
  }: BaseEdgeProps = $props();
</script>

<path
  {id}
  d={path}
  {style}
  class={['wasm-flow__edge-path', className]}
  fill="none"
  marker-start={markerStart}
  marker-end={markerEnd}
  {...rest}
/>

{#if interactionWidth}
  <path
    d={path}
    stroke-opacity={0}
    stroke-width={interactionWidth}
    fill="none"
    class="wasm-flow__edge-interaction"
  />
{/if}

{#if label && labelX !== undefined && labelY !== undefined}
  <EdgeLabel x={labelX} y={labelY} style={labelStyle}>
    {label}
  </EdgeLabel>
{/if}
