<script lang="ts">
  import {
    Background,
    BackgroundVariant,
    Controls,
    MiniMap,
    Panel,
    Position,
    SvelteFlow,
    type ColorMode,
    type Edge,
    type Node,
  } from '@wasmflow-rs/svelte';
  import type { ExampleProps } from '../types';

  let { colorMode }: ExampleProps = $props();

  const nodeDefaults = {
    sourcePosition: Position.Right,
    targetPosition: Position.Left,
  };

  let nodes = $state.raw<Node[]>([
    { id: 'A', position: { x: 0, y: 150 }, data: { label: 'A' }, ...nodeDefaults },
    { id: 'B', position: { x: 250, y: 0 }, data: { label: 'B' }, ...nodeDefaults },
    { id: 'C', position: { x: 250, y: 150 }, data: { label: 'C' }, ...nodeDefaults },
    { id: 'D', position: { x: 250, y: 300 }, data: { label: 'D' }, ...nodeDefaults },
  ]);

  let edges = $state.raw<Edge[]>([
    { id: 'A-B', source: 'A', target: 'B' },
    { id: 'A-C', source: 'A', target: 'C' },
    { id: 'A-D', source: 'A', target: 'D' },
  ]);

  let localColorMode = $state<'gallery' | ColorMode>('gallery');
  let forceColorMode = $state<ColorMode | undefined>(undefined);

  const effectiveColorMode = $derived(localColorMode === 'gallery' ? colorMode : localColorMode);
</script>

<SvelteFlow bind:nodes bind:edges colorMode={effectiveColorMode} {forceColorMode} fitView>
  <Controls />
  <Background variant={BackgroundVariant.Dots} />
  <MiniMap />

  <Panel position="top-right">
    <div class="hud-panel">
      <label class="hud-label" for="cm-mode">
        colorMode
        <select
          id="cm-mode"
          class="hud-select"
          bind:value={localColorMode}
          data-testid="colormode-select"
        >
          <option value="gallery">gallery ({colorMode})</option>
          <option value="light">light</option>
          <option value="dark">dark</option>
          <option value="system">system</option>
        </select>
      </label>
      <label class="hud-label" for="cm-force">
        forceColorMode
        <select
          id="cm-force"
          class="hud-select"
          value={forceColorMode ?? 'none'}
          onchange={(event) => {
            const value = event.currentTarget.value;
            forceColorMode = value === 'none' ? undefined : (value as ColorMode);
          }}
          data-testid="force-colormode-select"
        >
          <option value="none">none</option>
          <option value="light">light</option>
          <option value="dark">dark</option>
        </select>
      </label>
    </div>
  </Panel>
</SvelteFlow>
