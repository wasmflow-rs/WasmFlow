<script lang="ts">
  import { Position } from '../../lib/index.js';
  import BaseEdge from '../../lib/components/edges/BaseEdge.svelte';
  import EdgeReconnectAnchor from '../../lib/components/EdgeReconnectAnchor/EdgeReconnectAnchor.svelte';
  import EdgeToolbar from '../../lib/plugins/EdgeToolbar/EdgeToolbar.svelte';
  import { getStraightPath } from '@wasmflow-rs/system';
  import type { EdgeProps } from '../../lib/types/index.js';

  let { id, sourceX, sourceY, targetX, targetY, label }: EdgeProps = $props();
  const [path, labelX, labelY] = $derived(
    getStraightPath({ sourceX, sourceY, targetX, targetY }),
  );
</script>

<BaseEdge {id} {path} {labelX} {labelY} {label} />
<EdgeToolbar edgeId={id} x={labelX} y={labelY} isVisible>
  <span data-testid={`edge-toolbar-${id}`}>ET:{id}</span>
</EdgeToolbar>
<EdgeReconnectAnchor type="source" position={{ x: sourceX, y: sourceY }} />
<EdgeReconnectAnchor type="target" position={{ x: targetX, y: targetY }} />
