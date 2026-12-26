<script lang="ts">
  import { getStepPath } from '@wasmflow-rs/system';
  import BaseEdge from './BaseEdge.svelte';
  import type { StepEdgeProps } from '../../types/index.js';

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
  }: StepEdgeProps = $props();

  const [path, labelX, labelY] = $derived(
    getStepPath({
      sourceX,
      sourceY,
      sourcePosition,
      targetX,
      targetY,
      targetPosition,
      offset: pathOptions?.offset,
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
