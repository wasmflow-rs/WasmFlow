<script lang="ts">
  import { useNodesInitialized, useViewportInitialized } from '@wasmflow-rs/svelte';

  const nodesInitialized = useNodesInitialized();
  const viewportInitialized = useViewportInitialized();
</script>

<div
  style="position: absolute; left: 12px; bottom: 12px; z-index: 4; font-size: 11px; padding: 4px 8px; border-radius: 6px; background: var(--surface); border: 1px solid var(--border); color: var(--text-muted);"
>
  nodes: {nodesInitialized.current ? 'ready' : 'init'} · viewport: {viewportInitialized.current ? 'ready' : 'init'}
</div>
