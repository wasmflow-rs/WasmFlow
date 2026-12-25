<script lang="ts">
  import { Position } from '@wasmflow/system';
  import Handle from '../Handle/Handle.svelte';
  import type { NodeProps } from '../../types/index.js';

  let {
    data,
    isConnectable = true,
    sourcePosition = Position.Bottom,
  }: NodeProps = $props();
</script>

{data?.label ?? ''}
<Handle type="source" position={sourcePosition} {isConnectable} />
