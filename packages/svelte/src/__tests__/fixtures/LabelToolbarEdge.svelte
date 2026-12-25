<script lang="ts">
  import {
    BaseEdge,
    EdgeLabel,
    EdgeReconnectAnchor,
    EdgeToolbar,
    getStraightPath,
    type EdgeProps,
  } from '../../lib/index.js';

  let { id, sourceX, sourceY, targetX, targetY, label, data }: EdgeProps = $props();

  const [path, labelX, labelY] = $derived(
    getStraightPath({ sourceX, sourceY, targetX, targetY }),
  );
  const toolbarVisible = $derived(data?.toolbarVisible as boolean | undefined);
  const selectEdgeOnClick = $derived(Boolean(data?.selectEdgeOnClick));
  const onLabelClick = $derived(data?.onLabelClick as ((ev: MouseEvent) => void) | undefined);
  const onToolbarClick = $derived(data?.onToolbarClick as ((ev: MouseEvent) => void) | undefined);
</script>

<BaseEdge {id} {path} {labelX} {labelY} />
<EdgeLabel
  x={labelX}
  y={labelY}
  {selectEdgeOnClick}
  onclick={onLabelClick}
  data-testid={`custom-edge-label-${id}`}
>
  {String(label ?? id)}
</EdgeLabel>
<EdgeToolbar
  edgeId={id}
  x={labelX}
  y={labelY}
  isVisible={toolbarVisible}
  {selectEdgeOnClick}
  onclick={onToolbarClick}
>
  <span data-testid={`custom-edge-toolbar-${id}`}>TB:{id}</span>
</EdgeToolbar>
<EdgeReconnectAnchor type="source" position={{ x: sourceX, y: sourceY }} />
<EdgeReconnectAnchor type="target" position={{ x: targetX, y: targetY }} />
