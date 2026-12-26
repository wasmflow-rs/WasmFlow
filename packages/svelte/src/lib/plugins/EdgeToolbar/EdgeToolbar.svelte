<script lang="ts">
  import { getEdgeToolbarTransform } from '@wasmflow-rs/system';
  import { createPortalAttachment } from '../../actions/portal/index.js';
  import { getEdgeIdContext, useSvelteFlowStore } from '../../store/index.js';
  import { mergeStyles } from '../../utils/index.js';
  import type { EdgeToolbarProps } from './types.js';

  let {
    edgeId,
    x,
    y,
    alignX = 'center',
    alignY = 'center',
    isVisible,
    selectEdgeOnClick = false,
    class: className,
    style,
    children,
    onclick,
    ...rest
  }: EdgeToolbarProps = $props();

  const store = useSvelteFlowStore();
  const contextEdgeId = getEdgeIdContext();
  const resolvedEdgeId = $derived(edgeId ?? contextEdgeId);

  const edge = $derived(resolvedEdgeId ? store.edgeLookup.get(resolvedEdgeId) : undefined);
  const geom = $derived(resolvedEdgeId ? store.edgeGeometries.get(resolvedEdgeId) : undefined);

  const active = $derived(isVisible !== undefined ? isVisible : Boolean(edge?.selected));
  const posX = $derived(x ?? geom?.path.labelX ?? 0);
  const posY = $derived(y ?? geom?.path.labelY ?? 0);

  const transform = $derived(
    active ? getEdgeToolbarTransform(posX, posY, store.viewport.zoom, alignX, alignY) : '',
  );

  const toolbarStyle = $derived(
    mergeStyles(
      `position: absolute; transform: ${transform}; z-index: ${(geom?.zIndex ?? edge?.zIndex ?? 0) + 1}; pointer-events: all`,
      style,
    ),
  );

  function handleClick(event: MouseEvent & { currentTarget: EventTarget & HTMLDivElement }) {
    if (selectEdgeOnClick && resolvedEdgeId) {
      store.handleEdgeSelection(resolvedEdgeId);
    }
    onclick?.(event);
  }
</script>

{#if active}
  <div
    {@attach createPortalAttachment(store, 'edge-labels')}
    class={['wasm-flow__edge-toolbar', 'nodrag', 'nopan', className]}
    style={toolbarStyle}
    data-id={resolvedEdgeId}
    data-testid="wf__edge-toolbar"
    onclick={handleClick}
    {...rest}
  >
    {@render children?.()}
  </div>
{/if}
