<script lang="ts">
  import { portal } from '../../actions/portal/index.js';
  import type { ViewportPortalProps } from './types.js';

  let { target, children, class: className, ...rest }: ViewportPortalProps = $props();
</script>

<div
  use:portal={`viewport-${target}`}
  class={['wasm-flow__viewport-portal', className]}
  {...rest}
>
  {@render children?.()}
</div>
