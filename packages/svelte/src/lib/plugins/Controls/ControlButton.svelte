<script lang="ts">
  import { mergeStyles } from '../../utils/index.js';
  import type { ControlButtonProps } from './types.js';

  let {
    class: className,
    style,
    bgColor,
    bgColorHover,
    color,
    colorHover,
    borderColor,
    children,
    type = 'button',
    ...rest
  }: ControlButtonProps = $props();

  const btnStyle = $derived(
    mergeStyles(
      bgColor ? `--xy-controls-button-background-color-props: ${bgColor}` : undefined,
      bgColorHover ? `--xy-controls-button-background-color-hover-props: ${bgColorHover}` : undefined,
      color ? `--xy-controls-button-color-props: ${color}` : undefined,
      colorHover ? `--xy-controls-button-color-hover-props: ${colorHover}` : undefined,
      borderColor ? `--xy-controls-button-border-color-props: ${borderColor}` : undefined,
      style,
    ),
  );
</script>

<button
  {type}
  class={['wasm-flow__controls-button', className]}
  style={btnStyle}
  {...rest}
>
  {@render children?.()}
</button>
