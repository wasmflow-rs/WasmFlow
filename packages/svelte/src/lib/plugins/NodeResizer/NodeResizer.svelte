<script lang="ts">
  import { ResizeControlVariant, type ControlLinePosition, type ControlPosition } from '@wasmflow-rs/system';
  import NodeResizeControl from './NodeResizeControl.svelte';
  import type { NodeResizerProps } from './types.js';

  const handlePositions: ControlPosition[] = ['top-left', 'top-right', 'bottom-left', 'bottom-right'];
  const linePositions: ControlLinePosition[] = ['top', 'right', 'bottom', 'left'];

  let {
    nodeId,
    isVisible = true,
    color,
    handleClass,
    handleStyle,
    lineClass,
    lineStyle,
    minWidth = 10,
    minHeight = 10,
    maxWidth = Number.MAX_VALUE,
    maxHeight = Number.MAX_VALUE,
    keepAspectRatio = false,
    autoScale = true,
    resizeDirection,
    shouldResize,
    onResizeStart,
    onResize,
    onResizeEnd,
  }: NodeResizerProps = $props();
</script>

{#if isVisible}
  {#each linePositions as pos (pos)}
    <NodeResizeControl
      {nodeId}
      position={pos}
      variant={ResizeControlVariant.Line}
      class={lineClass}
      style={lineStyle}
      {color}
      {minWidth}
      {minHeight}
      {maxWidth}
      {maxHeight}
      {keepAspectRatio}
      autoScale={false}
      {resizeDirection}
      {shouldResize}
      {onResizeStart}
      {onResize}
      {onResizeEnd}
    />
  {/each}
  {#each handlePositions as pos (pos)}
    <NodeResizeControl
      {nodeId}
      position={pos}
      variant={ResizeControlVariant.Handle}
      class={handleClass}
      style={handleStyle}
      {color}
      {minWidth}
      {minHeight}
      {maxWidth}
      {maxHeight}
      {keepAspectRatio}
      {autoScale}
      {resizeDirection}
      {shouldResize}
      {onResizeStart}
      {onResize}
      {onResizeEnd}
    />
  {/each}
{/if}
