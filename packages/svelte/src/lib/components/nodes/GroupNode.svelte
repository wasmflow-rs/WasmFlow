<script lang="ts">
  import type { NodeProps } from '../../types/index.js';

  let { data }: NodeProps = $props();
</script>

{#if data?.label}
  {data.label}
{/if}
