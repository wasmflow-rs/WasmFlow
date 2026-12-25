<script lang="ts">
  import type { NodeProps } from '../../lib/types/index.js';

  let { id, data }: NodeProps = $props();
</script>

<div class="drag-handle-node" data-testid={`dh-node-${id}`}>
  <div class="my-drag-handle" data-testid={`dh-handle-${id}`}>Grip</div>
  <div class="nodrag" data-testid={`dh-nodrag-${id}`}>NoDrag</div>
  <div class="custom-blocked" data-testid={`dh-custom-nodrag-${id}`}>Blocked</div>
  <span data-testid={`dh-body-${id}`}>{String(data?.label ?? id)}</span>
</div>
