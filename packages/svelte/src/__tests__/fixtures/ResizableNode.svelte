<script lang="ts">
  import {
    NodeResizer,
    NodeToolbar,
    Position,
    type OnResize,
    type OnResizeEnd,
    type OnResizeStart,
    type NodeProps,
  } from '../../lib/index.js';

  let { id, data, selected }: NodeProps = $props();

  const minWidth = $derived((data?.minWidth as number | undefined) ?? 40);
  const minHeight = $derived((data?.minHeight as number | undefined) ?? 30);
  const maxWidth = $derived((data?.maxWidth as number | undefined) ?? Number.MAX_VALUE);
  const maxHeight = $derived((data?.maxHeight as number | undefined) ?? Number.MAX_VALUE);
  const keepAspectRatio = $derived(Boolean(data?.keepAspectRatio));
  const toolbarVisible = $derived(data?.toolbarVisible as boolean | undefined);
  const onResizeStart = $derived(data?.onResizeStart as OnResizeStart | undefined);
  const onResize = $derived(data?.onResize as OnResize | undefined);
  const onResizeEnd = $derived(data?.onResizeEnd as OnResizeEnd | undefined);
  const showToolbar = $derived(data?.showToolbar !== false);
</script>

<div class="resizable-node" data-testid={`resizable-${id}`}>
  {#if showToolbar}
    <NodeToolbar
      isVisible={toolbarVisible}
      position={(data?.toolbarPosition as Position | undefined) ?? Position.Top}
    >
      <span data-testid={`ntoolbar-${id}`}>NT:{id}</span>
    </NodeToolbar>
  {/if}
  <NodeResizer
    isVisible={selected || data?.alwaysResize === true}
    {minWidth}
    {minHeight}
    {maxWidth}
    {maxHeight}
    {keepAspectRatio}
    {onResizeStart}
    {onResize}
    {onResizeEnd}
  />
  <span>{String(data?.label ?? id)}</span>
</div>
