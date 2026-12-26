<script lang="ts">
  import type { BuiltInNode, NodeProps } from '@wasmflow-rs/svelte';

  let { data = { label: 'Node' } }: NodeProps<BuiltInNode> = $props();
</script>

<div class="custom-node-card">
  <div>{data.label}</div>
  <div class="custom-drag-handle">Drag Handle</div>
</div>
