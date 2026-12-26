<script lang="ts">
  import { getBezierPath, useConnection } from '@wasmflow-rs/svelte';

  const connection = useConnection();

  const path = $derived.by(() => {
    if (!connection.current.inProgress) {
      return null;
    }
    const { from, to, fromPosition, toPosition } = connection.current;
    const [edgePath] = getBezierPath({
      sourceX: from.x,
      sourceY: from.y,
      sourcePosition: fromPosition,
      targetX: to.x,
      targetY: to.y,
      targetPosition: toPosition,
    });
    return edgePath;
  });

  const strokeColor = $derived(connection.current.fromHandle?.id ?? '#6366f1');
</script>

{#if connection.current.inProgress && path}
  <path d={path} fill="none" stroke={strokeColor} stroke-width={2.5} />
{/if}
