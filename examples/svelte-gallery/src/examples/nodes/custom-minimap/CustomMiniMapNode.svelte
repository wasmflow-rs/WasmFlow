<script lang="ts">
  import type { MiniMapNodeProps } from '@wasmflow-rs/svelte';

  let { id, x = 0, y = 0, width = 120, height = 40, selected = false }: MiniMapNodeProps = $props();

  const cx = $derived(x + width / 2);
  const cy = $derived(y + height / 2);
  const r = $derived(Math.max(12, Math.min(width, height) * 0.65));
</script>

<circle {cx} {cy} {r} fill={selected ? '#ff6b6b' : '#ffcc00'} stroke="#1f2937" stroke-width="2" />
<text
  x={cx}
  y={cy}
  text-anchor="middle"
  dominant-baseline="middle"
  fill="#1e3a8a"
  font-size="18"
  font-family="Arial, sans-serif"
  font-weight="bold"
>
  {id}
</text>
