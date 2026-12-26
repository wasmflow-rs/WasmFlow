<script lang="ts">
  import { SvelteFlowProvider } from '@wasmflow-rs/svelte';
  import Flow from './Flow.svelte';
  import type { ExampleProps } from '../../types';

  let { colorMode }: ExampleProps = $props();
</script>

<SvelteFlowProvider>
  <Flow {colorMode} />
</SvelteFlowProvider>
