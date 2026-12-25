<script lang="ts">
  import type { PanelProps } from './types.js';

  let {
    position = 'top-left',
    class: className,
    style,
    children,
    ...rest
  }: PanelProps = $props();

  const positionClasses = $derived(position.split('-'));
</script>

<div class={['wasm-flow__panel', ...positionClasses, className]} {style} {...rest}>
  {@render children?.()}
</div>
