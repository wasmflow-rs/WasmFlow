<script lang="ts">
  import { getSmoothStepPath } from '@wasmflow-rs/system';
  import BaseEdge from './BaseEdge.svelte';
  import type { SmoothStepEdgeProps } from '../../types/index.js';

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
  }: SmoothStepEdgeProps = $props();

  const [path, labelX, labelY] = $derived(
    getSmoothStepPath({
      sourceX,
      sourceY,
      sourcePosition,
      targetX,
      targetY,
      targetPosition,
      borderRadius: pathOptions?.borderRadius,
      offset: pathOptions?.offset,
      stepPosition: pathOptions?.stepPosition,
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
