<script lang="ts">
  import { mount, unmount } from 'svelte';
  import flowStyles from '@wasmflow-rs/svelte/style.css?inline';
  import ShadowFlow from './ShadowFlow.svelte';
  import type { ExampleProps } from '../../types';

  let { colorMode }: ExampleProps = $props();

  let lastClick = $state('No clicks yet');

  function getColorMode() {
    return colorMode;
  }

  function mountShadow(host: HTMLElement) {
    const root = host.shadowRoot ?? host.attachShadow({ mode: 'open' });
    const style = document.createElement('style');
    style.textContent = flowStyles;
    const container = document.createElement('div');
    container.style.width = '100%';
    container.style.height = '100%';
    root.replaceChildren(style, container);

    const app = mount(ShadowFlow, {
      target: container,
      props: {
        oninteract: (label: string) => {
          lastClick = label;
        },
        getColorMode,
      },
    });

    return () => {
      void unmount(app);
      root.replaceChildren();
    };
  }
</script>

<div class="example-column">
  <div style="display: flex; align-items: center; justify-content: space-between; padding: 8px 12px; border-bottom: 1px solid var(--border); background: var(--surface); font-size: 12px;">
    <span>Hosted inside an open <code>ShadowRoot</code> with inlined <code>@wasmflow-rs/svelte/style.css</code></span>
    <output data-testid="last-click" style="font-weight: 600;">Last click: {lastClick}</output>
  </div>
  <div class="shadow-host" {@attach mountShadow}></div>
</div>
