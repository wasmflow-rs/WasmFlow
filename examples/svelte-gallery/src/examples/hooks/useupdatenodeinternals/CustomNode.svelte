<script lang="ts">
  import { Handle, Position, useUpdateNodeInternals, type NodeProps } from '@wasmflow-rs/svelte';

  let { id }: NodeProps = $props();

  const updateNodeInternals = useUpdateNodeInternals();
  let handleCount = $state(1);

  function addHandle() {
    handleCount += 1;
    updateNodeInternals(id);
  }
</script>

<div class="custom-node-card" style="min-width: 140px; text-align: center;">
  <Handle type="target" position={Position.Top} />
  <button type="button" class="btn primary" onclick={addHandle}>
    add handle ({handleCount})
  </button>
  {#each Array.from({ length: handleCount }, (_, i) => i) as idx (idx)}
    <Handle
      type="source"
      position={Position.Bottom}
      id={`h-${idx}`}
      style={`left: ${((idx + 1) / (handleCount + 1)) * 100}%;`}
    />
  {/each}
</div>
