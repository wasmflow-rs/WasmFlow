<script lang="ts">
  import { useSvelteFlowStore } from '../../store/index.js';
  import { mergeStyles } from '../../utils/index.js';
  import DotPattern from './DotPattern.svelte';
  import LinePattern from './LinePattern.svelte';
  import { BackgroundVariant, type BackgroundProps } from './types.js';

  let {
    id,
    bgColor,
    patternColor,
    patternClass,
    class: className,
    gap = 20,
    size,
    lineWidth = 1,
    variant = BackgroundVariant.Dots,
    offset = 0,
  }: BackgroundProps = $props();

  const store = useSvelteFlowStore();

  const defaultSizes: Record<BackgroundVariant, number> = {
    [BackgroundVariant.Dots]: 1,
    [BackgroundVariant.Lines]: 1,
    [BackgroundVariant.Cross]: 6,
  };

  const patternId = $derived(`pattern-${store.flowId}${id ? `-${id}` : ''}`);
  const gapXY = $derived<[number, number]>(Array.isArray(gap) ? gap : [gap, gap]);
  const offsetXY = $derived<[number, number]>(Array.isArray(offset) ? offset : [offset, offset]);
  const scaledGap = $derived<[number, number]>([
    gapXY[0] * store.viewport.zoom || 1,
    gapXY[1] * store.viewport.zoom || 1,
  ]);
  const patternSize = $derived((size ?? defaultSizes[variant]) * store.viewport.zoom);
  const patternDimensions = $derived<[number, number]>(
    variant === BackgroundVariant.Cross ? [patternSize, patternSize] : scaledGap,
  );
  const patternOffset = $derived<[number, number]>(
    variant === BackgroundVariant.Dots
      ? [patternSize / 2, patternSize / 2]
      : [patternDimensions[0] / 2, patternDimensions[1] / 2],
  );
  const x = $derived((store.viewport.x % scaledGap[0]) - patternOffset[0] + offsetXY[0] * store.viewport.zoom);
  const y = $derived((store.viewport.y % scaledGap[1]) - patternOffset[1] + offsetXY[1] * store.viewport.zoom);
  const containerStyle = $derived(
    mergeStyles(
      bgColor ? `--xy-background-color-props: ${bgColor}` : undefined,
      patternColor ? `--xy-background-pattern-color-props: ${patternColor}` : undefined,
    ),
  );
</script>

<svg
  class={['wasm-flow__background', 'wasm-flow__container', className]}
  style={containerStyle}
  data-testid="wf__background"
>
  <pattern
    id={patternId}
    {x}
    {y}
    width={scaledGap[0]}
    height={scaledGap[1]}
    patternUnits="userSpaceOnUse"
    patternTransform={`translate(-${patternOffset[0]},-${patternOffset[1]})`}
  >
    {#if variant === BackgroundVariant.Dots}
      <DotPattern radius={patternSize / 2} color={patternColor} className={patternClass} />
    {:else}
      <LinePattern
        dimensions={patternDimensions}
        variant={variant === BackgroundVariant.Cross ? 'cross' : 'lines'}
        {lineWidth}
        color={patternColor}
        className={patternClass}
      />
    {/if}
  </pattern>
  <rect x="0" y="0" width="100%" height="100%" fill={`url(#${patternId})`} />
</svg>
