<script lang="ts">
  import { getStraightPath } from '@wasmflow-rs/system';
  import BaseEdge from './BaseEdge.svelte';
  import type { StraightEdgeProps } from '../../types/index.js';

  let {
    id,
    sourceX,
    sourceY,
    targetX,
    targetY,
    label,
    labelStyle,
    markerStart,
    markerEnd,
    interactionWidth,
    style,
    class: className,
  }: StraightEdgeProps = $props();

  const [path, labelX, labelY] = $derived(
    getStraightPath({
      sourceX,
      sourceY,
      targetX,
      targetY,
    }),
  );
</script>

<BaseEdge
  {id}
  {path}
  {labelX}
  {labelY}
  {label}
  {labelStyle}
  {markerStart}
  {markerEnd}
  {interactionWidth}
  {style}
  class={className}
/>
