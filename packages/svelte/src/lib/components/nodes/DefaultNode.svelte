<script lang="ts">
  import { Position } from '@wasmflow-rs/system';
  import Handle from '../Handle/Handle.svelte';
  import type { NodeProps } from '../../types/index.js';

  let {
    data,
    isConnectable = true,
    sourcePosition = Position.Bottom,
    targetPosition = Position.Top,
  }: NodeProps = $props();
</script>

<Handle type="target" position={targetPosition} {isConnectable} />
{data?.label ?? ''}
<Handle type="source" position={sourcePosition} {isConnectable} />
