<script lang="ts">
  import {
    ResizeControlVariant,
    WasmResizer,
    type ControlPosition,
    type NodeChange,
  } from '@wasmflow-rs/system';
  import { getNodeIdContext, useSvelteFlowStore } from '../../store/index.js';
  import { mergeStyles } from '../../utils/index.js';
  import type { ResizeControlProps } from './types.js';

  let {
    nodeId,
    position = 'bottom-right',
    variant = ResizeControlVariant.Handle,
    color,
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
    class: className,
    style,
    children,
    ...rest
  }: ResizeControlProps = $props();

  const store = useSvelteFlowStore();
  const contextNodeId = getNodeIdContext();
  const targetNodeId = $derived(nodeId ?? contextNodeId ?? '');

  let controlEl = $state<HTMLDivElement | null>(null);
  let resizer: WasmResizer | null = null;

  const positionClasses = $derived((position as ControlPosition).split('-'));
  const isHandle = $derived(variant === ResizeControlVariant.Handle);
  const scale = $derived(isHandle && autoScale ? 1 / Math.max(store.viewport.zoom, 0.01) : 1);

  const controlStyle = $derived(
    mergeStyles(
      color
        ? isHandle
          ? `background-color: ${color}; border-color: ${color}`
          : `border-color: ${color}`
        : undefined,
      isHandle && autoScale ? `transform: scale(${scale})` : undefined,
      style,
    ),
  );

  $effect(() => {
    const el = controlEl;
    if (!el) return;
    const instance = new WasmResizer(el, store.engine);
    resizer = instance;
    return () => {
      instance.destroy();
      if (resizer === instance) {
        resizer = null;
      }
    };
  });

  $effect(() => {
    const instance = resizer;
    if (!instance || !targetNodeId) return;
    instance.update({
      nodeId: targetNodeId,
      controlPosition: position,
      minWidth,
      maxWidth,
      minHeight,
      maxHeight,
      keepAspectRatio,
      resizeDirection,
      getPaneElement: () => store.paneNode,
      onChanges: (changes) => {
        store.queueNodeChanges(changes as NodeChange[] as never);
      },
      shouldResize,
      onResizeStart,
      onResize,
      onResizeEnd,
    });
  });
</script>

<div
  bind:this={controlEl}
  class={[
    'wasm-flow__resize-control',
    'nodrag',
    ...positionClasses,
    variant,
    className,
  ]}
  style={controlStyle}
  data-testid={`wf__resize-control-${variant}-${position}`}
  {...rest}
>
  {@render children?.()}
</div>
