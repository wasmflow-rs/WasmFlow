<script lang="ts">
  import {
    BaseEdge,
    EdgeLabel,
    getBezierPath,
    useEdges,
    type EdgeProps,
  } from '@wasmflow-rs/svelte';

  let props: EdgeProps = $props();

  const edgeGeometry = $derived(
    getBezierPath({
      sourceX: props.sourceX,
      sourceY: props.sourceY,
      targetX: props.targetX,
      targetY: props.targetY,
      sourcePosition: props.sourcePosition,
      targetPosition: props.targetPosition,
    }),
  );

  const path = $derived(edgeGeometry[0]);
  const labelX = $derived(edgeGeometry[1]);
  const labelY = $derived(edgeGeometry[2]);

  const edges = useEdges();

  function removeEdge(event: MouseEvent) {
    event.stopPropagation();
    edges.current = edges.current.filter((e) => e.id !== props.id);
  }
</script>

<BaseEdge {path} {labelX} {labelY} id={props.id} style={props.style} markerStart={props.markerStart} markerEnd={props.markerEnd} />

<EdgeLabel x={labelX} y={labelY} selectEdgeOnClick>
  <button type="button" class="edge-delete-btn" onclick={removeEdge} aria-label="Delete edge">
    ×
  </button>
</EdgeLabel>
