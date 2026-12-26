<script lang="ts">
  import { BezierEdge, type EdgeProps } from '@wasmflow-rs/svelte';

  let props: EdgeProps = $props();
</script>

<BezierEdge {...props} pathOptions={{ curvature: 1 }} />
