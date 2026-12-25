<script lang="ts">
  import { createPortalAttachment } from '../../actions/portal/index.js';
  import { getEdgeIdContext, useSvelteFlowStore } from '../../store/index.js';
  import { mergeStyles } from '../../utils/index.js';
  import type { EdgeLabelProps } from './types.js';

  let {
    x = 0,
    y = 0,
    width,
    height,
    selectEdgeOnClick = false,
    transparent = false,
    class: className,
    style,
    children,
    onclick,
    ...rest
  }: EdgeLabelProps = $props();

  const store = useSvelteFlowStore();
  const edgeId = getEdgeIdContext();

  const labelStyle = $derived(
    mergeStyles(
      `position: absolute; transform: translate(-50%, -50%) translate(${x}px, ${y}px); pointer-events: all`,
      width !== undefined ? `width: ${width}px` : undefined,
      height !== undefined ? `height: ${height}px` : undefined,
      transparent ? 'background: transparent' : undefined,
      style,
    ),
  );

  function handleClick(event: MouseEvent & { currentTarget: EventTarget & HTMLDivElement }) {
    if (selectEdgeOnClick && edgeId) {
      store.handleEdgeSelection(edgeId);
    }
    onclick?.(event);
  }
</script>

<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
<div
  {@attach createPortalAttachment(store, 'edge-labels')}
  class={['wasm-flow__edge-label', 'nodrag', 'nopan', className]}
  style={labelStyle}
  tabindex={selectEdgeOnClick ? 0 : undefined}
  role={selectEdgeOnClick ? 'button' : undefined}
  onclick={handleClick}
  {...rest}
>
  {@render children?.()}
</div>
