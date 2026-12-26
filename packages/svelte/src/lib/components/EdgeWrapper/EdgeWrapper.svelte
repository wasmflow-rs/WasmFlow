<script lang="ts">
  import type { Component } from 'svelte';
  import {
    elementSelectionKeys,
    getMarkerId,
    Position,
  } from '@wasmflow-rs/system';
  import { setEdgeIdContext, useSvelteFlowStore } from '../../store/index.js';
  import { getMarkerUrl } from '../../utils/index.js';
  import BezierEdge from '../edges/BezierEdge.svelte';
  import SimpleBezierEdge from '../edges/SimpleBezierEdge.svelte';
  import SmoothStepEdge from '../edges/SmoothStepEdge.svelte';
  import StepEdge from '../edges/StepEdge.svelte';
  import StraightEdge from '../edges/StraightEdge.svelte';

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const builtinEdgeTypes: Record<string, Component<any>> = {
    default: BezierEdge,
    bezier: BezierEdge,
    simplebezier: SimpleBezierEdge,
    smoothstep: SmoothStepEdge,
    step: StepEdge,
    straight: StraightEdge,
  };

  let { id }: { id: string } = $props();

  const store = useSvelteFlowStore();
  // svelte-ignore state_referenced_locally
  setEdgeIdContext(id);

  const edge = $derived(store.edgeLookup.get(id));
  const geom = $derived(store.edgeGeometries.get(id));
  const sourceNode = $derived(edge ? store.nodeLookup.get(edge.source) : undefined);
  const targetNode = $derived(edge ? store.nodeLookup.get(edge.target) : undefined);

  const edgeType = $derived(edge?.type ?? 'default');
  const EdgeComponent = $derived(
    store.edgeTypes[edgeType] ?? builtinEdgeTypes[edgeType] ?? BezierEdge,
  );

  const isSelectable = $derived(
    Boolean(edge && (edge.selectable ?? store.elementsSelectable)),
  );
  const isFocusable = $derived(
    Boolean(edge && (edge.focusable ?? store.edgesFocusable)),
  );
  const isHidden = $derived(Boolean(edge?.hidden));
  const isSelected = $derived(Boolean(edge?.selected));

  const markerStartUrl = $derived(
    edge?.markerStart ? getMarkerUrl(getMarkerId(edge.markerStart, store.flowId)) : undefined,
  );
  const markerEndUrl = $derived(
    edge?.markerEnd ? getMarkerUrl(getMarkerId(edge.markerEnd, store.flowId)) : undefined,
  );

  const fallbackPosition = $derived.by(() => {
    const sx = sourceNode ? sourceNode.internals.positionAbsolute.x + (sourceNode.measured?.width ?? sourceNode.width ?? 150) / 2 : 0;
    const sy = sourceNode ? sourceNode.internals.positionAbsolute.y + (sourceNode.measured?.height ?? sourceNode.height ?? 40) : 0;
    const tx = targetNode ? targetNode.internals.positionAbsolute.x + (targetNode.measured?.width ?? targetNode.width ?? 150) / 2 : 0;
    const ty = targetNode ? targetNode.internals.positionAbsolute.y : 0;
    return {
      sourceX: sx,
      sourceY: sy,
      targetX: tx,
      targetY: ty,
      sourcePosition: sourceNode?.sourcePosition ?? Position.Bottom,
      targetPosition: targetNode?.targetPosition ?? Position.Top,
    };
  });

  const pos = $derived(geom?.position ?? fallbackPosition);
  const zIndex = $derived(geom?.zIndex ?? edge?.zIndex ?? 0);

  function handleClick(event: MouseEvent) {
    if (!edge) return;
    if (isSelectable) {
      store.handleEdgeSelection(id);
    }
    store.onedgeclick?.({ edge, event });
  }

  function handleContextMenu(event: MouseEvent) {
    if (!edge) return;
    store.onedgecontextmenu?.({ edge, event });
  }

  function handlePointerEnter(event: PointerEvent) {
    if (!edge) return;
    store.onedgepointerenter?.({ edge, event });
  }

  function handlePointerLeave(event: PointerEvent) {
    if (!edge) return;
    store.onedgepointerleave?.({ edge, event });
  }

  function handleKeyDown(event: KeyboardEvent) {
    if (!edge || store.disableKeyboardA11y || !isSelectable) return;
    if (elementSelectionKeys.includes(event.key)) {
      store.handleEdgeSelection(id);
    }
  }
</script>

{#if edge && !isHidden}
  <svg style={`z-index: ${zIndex};`}>
    <!-- svelte-ignore a11y_no_noninteractive_tabindex -->
    <g
      data-id={id}
      data-testid={`wf__edge-${id}`}
      class={[
        'wasm-flow__edge',
        `wasm-flow__edge-${edgeType}`,
        {
          selected: isSelected,
          selectable: isSelectable,
          animated: edge.animated,
          inactive: !isSelectable && !store.onedgeclick,
        },
        edge.class,
        edge.className,
      ]}
      tabindex={isFocusable ? 0 : undefined}
      role={edge.ariaRole ?? (isFocusable ? 'group' : undefined)}
      aria-label={edge.ariaLabel ?? `Edge from ${edge.source} to ${edge.target}`}
      aria-describedby={store.disableKeyboardA11y
        ? undefined
        : `wasm-flow__edge-desc-${store.flowId}`}
      onclick={handleClick}
      oncontextmenu={handleContextMenu}
      onpointerenter={handlePointerEnter}
      onpointerleave={handlePointerLeave}
      onkeydown={handleKeyDown}
      {...edge.domAttributes}
    >
      <EdgeComponent
        id={edge.id}
        source={edge.source}
        target={edge.target}
        sourceHandleId={edge.sourceHandle}
        targetHandleId={edge.targetHandle}
        type={edgeType}
        selected={isSelected}
        animated={edge.animated}
        hidden={edge.hidden}
        deletable={edge.deletable}
        selectable={isSelectable}
        data={edge.data}
        label={edge.label}
        labelStyle={edge.labelStyle}
        style={edge.style}
        class={edge.class}
        interactionWidth={edge.interactionWidth}
        markerStart={markerStartUrl}
        markerEnd={markerEndUrl}
        pathOptions={edge.pathOptions}
        sourceX={pos.sourceX}
        sourceY={pos.sourceY}
        targetX={pos.targetX}
        targetY={pos.targetY}
        sourcePosition={pos.sourcePosition}
        targetPosition={pos.targetPosition}
        {zIndex}
      />
    </g>
  </svg>
{/if}
