<script lang="ts">
  import { getBezierPath } from '@wasmflow-rs/system';
  import BaseEdge from './BaseEdge.svelte';
  import type { BezierEdgeProps } from '../../types/index.js';

  let {
    id,
    sourceX,
    sourceY,
    sourcePosition,
    targetX,
    targetY,
    targetPosition,
    pathOptions,
    label,
    labelStyle,
    markerStart,
    markerEnd,
    interactionWidth,
    style,
    class: className,
  }: BezierEdgeProps = $props();

  const [path, labelX, labelY] = $derived(
    getBezierPath({
      sourceX,
      sourceY,
      sourcePosition,
      targetX,
      targetY,
      targetPosition,
      curvature: pathOptions?.curvature,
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
