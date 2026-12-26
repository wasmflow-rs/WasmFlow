<script lang="ts">
  import { getSimpleBezierPath } from '@wasmflow-rs/system';
  import BaseEdge from './BaseEdge.svelte';
  import type { SimpleBezierEdgeProps } from '../../types/index.js';

  let {
    id,
    sourceX,
    sourceY,
    sourcePosition,
    targetX,
    targetY,
    targetPosition,
    label,
    labelStyle,
    markerStart,
    markerEnd,
    interactionWidth,
    style,
    class: className,
  }: SimpleBezierEdgeProps = $props();

  const [path, labelX, labelY] = $derived(
    getSimpleBezierPath({
      sourceX,
      sourceY,
      sourcePosition,
      targetX,
      targetY,
      targetPosition,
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
