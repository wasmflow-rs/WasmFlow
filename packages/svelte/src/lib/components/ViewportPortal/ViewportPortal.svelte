<script lang="ts">
  import { createPortalAttachment } from '../../actions/portal/index.js';
  import { useSvelteFlowStore } from '../../store/index.js';
  import type { ViewportPortalProps } from './types.js';

  let { target, children, class: className, ...rest }: ViewportPortalProps = $props();
  const store = useSvelteFlowStore();
</script>

<div
  {@attach createPortalAttachment(store, `viewport-${target}`)}
  class={['wasm-flow__viewport-portal', className]}
  {...rest}
>
  {@render children?.()}
</div>
