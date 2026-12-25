<script lang="ts">
  let {
    color,
    radius,
    className,
  }: {
    color?: string;
    radius: number;
    className?: string;
  } = $props();
</script>

<circle cx={radius} cy={radius} r={radius} fill={color} class={['wasm-flow__background-pattern', 'dots', className]} />
