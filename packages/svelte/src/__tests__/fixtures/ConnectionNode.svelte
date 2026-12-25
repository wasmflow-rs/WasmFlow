<script lang="ts">
  import {
    Handle,
    Position,
    useNodeConnections,
    useUpdateNodeInternals,
    type IsValidConnection,
    type NodeConnection,
    type NodeProps,
  } from '../../lib/index.js';

  let { id, data }: NodeProps = $props();

  const updateInternals = useUpdateNodeInternals();
  const handleValidator = $derived(
    data?.isValidConnection as IsValidConnection | undefined,
  );
  const onHandleConnect = $derived(
    data?.onHandleConnect as ((conns: NodeConnection[]) => void) | undefined,
  );
  const onHandleDisconnect = $derived(
    data?.onHandleDisconnect as ((conns: NodeConnection[]) => void) | undefined,
  );
  const conns = useNodeConnections(() => ({ id }));

  $effect(() => {
    const register = data?.registerUpdateInternals as ((fn: () => void) => void) | undefined;
    register?.(() => updateInternals());
  });
</script>

<div class="conn-node" data-testid={`conn-node-${id}`}>
  <Handle
    type="target"
    position={Position.Left}
    id="in"
    isValidConnection={handleValidator}
    onconnect={onHandleConnect}
    ondisconnect={onHandleDisconnect}
  />
  <span data-testid={`conn-label-${id}`}>{String(data?.label ?? id)}:{conns.current.length}</span>
  <Handle
    type="source"
    position={Position.Right}
    id="out"
    isValidConnection={handleValidator}
  />
</div>
