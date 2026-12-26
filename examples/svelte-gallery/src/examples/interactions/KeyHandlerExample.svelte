<script lang="ts">
  import { Background, Panel, SvelteFlow, type Edge, type Node } from '@wasmflow-rs/svelte';
  import type { ExampleProps } from '../types';

  let { colorMode }: ExampleProps = $props();

  let nodes = $state.raw<Node[]>([
    { id: '1', type: 'input', data: { label: 'Node 1' }, position: { x: 250, y: 5 } },
    { id: '2', data: { label: 'Node 2' }, position: { x: 100, y: 100 } },
    { id: '3', data: { label: 'Node 3' }, position: { x: 400, y: 100 } },
  ]);

  let edges = $state.raw<Edge[]>([
    { id: 'e1-2', source: '1', target: '2' },
    { id: 'e1-3', source: '1', target: '3' },
  ]);

  let selectionMode = $state(false);

  function observePane(container: HTMLElement) {
    const pane = container.querySelector('.wasm-flow__pane');
    if (!pane) {
      return;
    }
    const update = () => {
      selectionMode = pane.classList.contains('selection');
    };
    const observer = new MutationObserver(update);
    update();
    observer.observe(pane, { attributes: true, attributeFilter: ['class'] });
    return () => observer.disconnect();
  }
</script>

<div style="width: 100%; height: 100%;" {@attach observePane}>
  <SvelteFlow bind:nodes bind:edges {colorMode} fitView>
    <Background />
    <Panel position="top-left">
      <div class="hud-panel" style="max-width: 300px;">
        <strong>Selection mode (Shift): {selectionMode ? 'ACTIVE' : 'inactive'}</strong>
        <span style="font-size: 11px; color: var(--text-muted);">
          Hold Shift to activate selection box mode. Stale modifiers clear cleanly on blur,
          Escape, or the next pointer/scroll/key interaction.
        </span>
      </div>
    </Panel>
  </SvelteFlow>
</div>
