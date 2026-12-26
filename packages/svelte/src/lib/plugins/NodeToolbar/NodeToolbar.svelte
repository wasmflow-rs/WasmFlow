<script lang="ts">
  import { getNodesBounds, getNodeToolbarTransform, Position } from '@wasmflow-rs/system';
  import { createPortalAttachment } from '../../actions/portal/index.js';
  import { getNodeIdContext, useSvelteFlowStore } from '../../store/index.js';
  import { mergeStyles, toEngineNode } from '../../utils/index.js';
  import type { NodeToolbarProps } from './types.js';

  let {
    nodeId,
    position = Position.Top,
    align = 'center',
    offset = 10,
    isVisible,
    class: className,
    style,
    children,
    ...rest
  }: NodeToolbarProps = $props();

  const store = useSvelteFlowStore();
  const contextNodeId = getNodeIdContext();

  const targetIds = $derived<string[]>(
    nodeId ? (Array.isArray(nodeId) ? nodeId : [nodeId]) : contextNodeId ? [contextNodeId] : [],
  );

  const targetNodes = $derived.by(() => {
    void store.nodes;
    void store.internalNodes;
    return targetIds
      .map((id) => store.nodeLookup.get(id))
      .filter((n): n is NonNullable<typeof n> => Boolean(n));
  });

  const selectedCount = $derived(store.nodes.filter((n) => n.selected).length);

  const active = $derived(
    isVisible !== undefined
      ? isVisible
      : targetNodes.length > 0 && targetNodes.every((n) => n.selected) && selectedCount === targetNodes.length,
  );

  const zIndex = $derived(
    targetNodes.reduce((max, n) => Math.max(max, n.internals.z ?? 0), 0) + 1,
  );

  const transform = $derived.by(() => {
    if (!active || targetNodes.length === 0) return '';
    const bounds = getNodesBounds(
      targetNodes.map((n) =>
        toEngineNode({
          ...n.internals.userNode,
          position: n.internals.positionAbsolute,
          measured: n.measured,
        }),
      ),
      { nodeOrigin: store.nodeOrigin },
    );
    return getNodeToolbarTransform(bounds, store.viewport, position, offset, align);
  });

  const toolbarStyle = $derived(
    mergeStyles(
      `position: absolute; transform: ${transform}; z-index: ${zIndex}; pointer-events: all`,
      style,
    ),
  );
</script>

{#if active && targetNodes.length > 0}
  <div
    {@attach createPortalAttachment(store, 'root')}
    class={['wasm-flow__node-toolbar', className]}
    style={toolbarStyle}
    data-id={targetIds.join(' ')}
    data-testid="wf__node-toolbar"
    {...rest}
  >
    {@render children?.()}
  </div>
{/if}
