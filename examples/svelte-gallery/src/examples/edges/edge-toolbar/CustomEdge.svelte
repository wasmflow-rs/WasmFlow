<script lang="ts">
  import {
    BaseEdge,
    EdgeToolbar,
    getBezierPath,
    useSvelteFlow,
    type EdgeProps,
  } from '@wasmflow-rs/svelte';

  const { deleteElements } = useSvelteFlow();

  let { id, sourceX, sourceY, sourcePosition, targetX, targetY, targetPosition }: EdgeProps = $props();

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

  function deleteEdge() {
    void deleteElements({ edges: [{ id }] });
  }
</script>

<BaseEdge {id} path={edgePath} />
<EdgeToolbar edgeId={id} x={labelX} y={labelY} isVisible>
  <div class="toolbar-pill">
    <button type="button" class="btn" style="padding: 2px 6px; font-size: 11px;" onclick={deleteEdge}>
      Delete
    </button>
  </div>
</EdgeToolbar>
