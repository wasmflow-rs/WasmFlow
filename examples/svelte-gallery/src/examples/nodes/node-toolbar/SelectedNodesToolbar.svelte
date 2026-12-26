<script lang="ts">
  import { NodeToolbar, useNodes } from '@wasmflow-rs/svelte';

  const nodes = useNodes();

  const selectedNodeIds = $derived(
    nodes.current.filter((node) => node.selected).map((node) => node.id),
  );
  const isVisible = $derived(selectedNodeIds.length > 1);
</script>

<NodeToolbar nodeId={selectedNodeIds} {isVisible}>
  <div class="toolbar-pill">
    <strong>{selectedNodeIds.length} selected</strong>
    <button type="button" class="btn primary" style="padding: 2px 8px; font-size: 11px;">
      Group action
    </button>
  </div>
</NodeToolbar>
