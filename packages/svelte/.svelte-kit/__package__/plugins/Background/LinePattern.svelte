<script lang="ts">
  let {
    dimensions,
    variant,
    lineWidth = 1,
    color,
    className,
  }: {
    dimensions: [number, number];
    variant: 'lines' | 'cross';
    lineWidth?: number;
    color?: string;
    className?: string;
  } = $props();
</script>

<path
  stroke={color}
  stroke-width={lineWidth}
  d={`M${dimensions[0] / 2} 0 V${dimensions[1]} M0 ${dimensions[1] / 2} H${dimensions[0]}`}
  class={['wasm-flow__background-pattern', variant, className]}
/>
