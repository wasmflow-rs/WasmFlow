<script lang="ts">
  import {
    BaseEdge,
    EdgeLabel,
    EdgeReconnectAnchor,
    getBezierPath,
    MarkerType,
    useSvelteFlow,
    type EdgeProps,
  } from '@wasmflow-rs/svelte';

  let {
    id,
    style,
    markerEnd,
    sourceX,
    sourceY,
    sourcePosition,
    targetX,
    targetY,
    targetPosition,
    selected,
  }: EdgeProps = $props();

  const geometry = $derived(
    getBezierPath({
      sourceX,
      sourceY,
      sourcePosition,
      targetX,
      targetY,
      targetPosition,
    }),
  );

  const edgePath = $derived(geometry[0]);
  const labelX = $derived(geometry[1]);
  const labelY = $derived(geometry[2]);

  const { updateEdge } = useSvelteFlow();
  let reconnecting = $state(false);
</script>

{#if !reconnecting}
  <BaseEdge {id} path={edgePath} {markerEnd} {style} />
  <EdgeLabel x={labelX} y={labelY}>
    <button
      type="button"
      class="edge-delete-btn"
      title="Update markers on edge e5-6"
      onclick={(event) => {
        event.stopPropagation();
        updateEdge('e5-6', {
          markerEnd: {
            type: MarkerType.Arrow,
            color: '#ffcc00',
            markerUnits: 'userSpaceOnUse',
            width: 20,
            height: 20,
            strokeWidth: 2,
          },
          markerStart: {
            type: MarkerType.ArrowClosed,
            color: '#ffcc00',
            orient: 'auto-start-reverse',
            markerUnits: 'userSpaceOnUse',
            width: 20,
            height: 20,
          },
        });
      }}
    >
      ×
    </button>
  </EdgeLabel>
{/if}

{#if selected}
  <EdgeReconnectAnchor bind:reconnecting type="source" position={{ x: sourceX, y: sourceY }} />
  <EdgeReconnectAnchor bind:reconnecting type="target" position={{ x: targetX, y: targetY }} />
{/if}
