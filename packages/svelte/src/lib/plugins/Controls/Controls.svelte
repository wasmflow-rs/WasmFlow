<script lang="ts">
  import Panel from '../../container/Panel/Panel.svelte';
  import { useSvelteFlowStore } from '../../store/index.js';
  import { mergeStyles } from '../../utils/index.js';
  import ControlButton from './ControlButton.svelte';
  import type { ControlsProps } from './types.js';

  let {
    position = 'bottom-left',
    showZoom = true,
    showFitView = true,
    showLock = true,
    buttonBgColor,
    buttonBgColorHover,
    buttonColor,
    buttonColorHover,
    buttonBorderColor,
    'aria-label': ariaLabel,
    style,
    class: className,
    orientation = 'vertical',
    children,
    before,
    after,
    fitViewOptions,
    ...rest
  }: ControlsProps = $props();

  const store = useSvelteFlowStore();

  const isInteractive = $derived(
    store.nodesDraggable || store.nodesConnectable || store.elementsSelectable,
  );
  const minZoomReached = $derived(store.viewport.zoom <= store.minZoom);
  const maxZoomReached = $derived(store.viewport.zoom >= store.maxZoom);

  const panelStyle = $derived(
    mergeStyles(
      buttonBgColor ? `--xy-controls-button-background-color-props: ${buttonBgColor}` : undefined,
      buttonBgColorHover ? `--xy-controls-button-background-color-hover-props: ${buttonBgColorHover}` : undefined,
      buttonColor ? `--xy-controls-button-color-props: ${buttonColor}` : undefined,
      buttonColorHover ? `--xy-controls-button-color-hover-props: ${buttonColorHover}` : undefined,
      buttonBorderColor ? `--xy-controls-button-border-color-props: ${buttonBorderColor}` : undefined,
      style,
    ),
  );

  function onToggleInteractive() {
    const next = !isInteractive;
    store.nodesDraggable = next;
    store.nodesConnectable = next;
    store.elementsSelectable = next;
  }
</script>

<Panel
  {position}
  class={['wasm-flow__controls', orientation, className]}
  style={panelStyle}
  aria-label={ariaLabel ?? store.ariaLabelConfig['controls.ariaLabel']}
  data-testid="wf__controls"
  {...rest}
>
  {@render before?.()}
  {#if showZoom}
    <ControlButton
      class="wasm-flow__controls-zoomin"
      title={store.ariaLabelConfig['controls.zoomIn.ariaLabel']}
      aria-label={store.ariaLabelConfig['controls.zoomIn.ariaLabel']}
      disabled={maxZoomReached}
      onclick={() => void store.zoomIn()}
    >
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32">
        <path d="M32 18.133H18.133V32h-4.266V18.133H0v-4.266h13.867V0h4.266v13.867H32z" />
      </svg>
    </ControlButton>
    <ControlButton
      class="wasm-flow__controls-zoomout"
      title={store.ariaLabelConfig['controls.zoomOut.ariaLabel']}
      aria-label={store.ariaLabelConfig['controls.zoomOut.ariaLabel']}
      disabled={minZoomReached}
      onclick={() => void store.zoomOut()}
    >
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 5">
        <path d="M0 0h32v4.2H0z" />
      </svg>
    </ControlButton>
  {/if}
  {#if showFitView}
    <ControlButton
      class="wasm-flow__controls-fitview"
      title={store.ariaLabelConfig['controls.fitView.ariaLabel']}
      aria-label={store.ariaLabelConfig['controls.fitView.ariaLabel']}
      onclick={() => void store.fitView(fitViewOptions)}
    >
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 30">
        <path d="M3.692 4.63c0-.53.4-.938.939-.938h5.215V0H4.708C2.13 0 0 2.054 0 4.63v5.216h3.692V4.631zM27.354 0h-5.2v3.692h5.17c.53 0 .984.4.984.939v5.215H32V4.631A4.624 4.624 0 0027.354 0zm.954 24.83c0 .532-.4.94-.939.94h-5.215v3.768h5.215c2.577 0 4.631-2.13 4.631-4.707v-5.139h-3.692v5.139zm-23.677.94c-.531 0-.939-.4-.939-.94v-5.138H0v5.139c0 2.577 2.13 4.707 4.708 4.707h5.138V25.77H4.631z" />
      </svg>
    </ControlButton>
  {/if}
  {#if showLock}
    <ControlButton
      class="wasm-flow__controls-interactive"
      title={store.ariaLabelConfig['controls.interactive.ariaLabel']}
      aria-label={store.ariaLabelConfig['controls.interactive.ariaLabel']}
      onclick={onToggleInteractive}
    >
      {#if isInteractive}
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 25 32">
          <path d="M21.333 10.667H19.81V7.619C19.81 3.429 16.38 0 12.19 0c-4.114 1.828-1.37 2.133.305 2.438 1.676.305 4.42 2.59 4.42 5.181v3.048H3.047A3.056 3.056 0 000 13.714v15.238A3.056 3.056 0 003.048 32h18.285a3.056 3.056 0 003.048-3.048V13.714a3.056 3.056 0 00-3.048-3.047zM12.19 24.533a3.056 3.056 0 01-3.047-3.047 3.056 3.056 0 013.047-3.048 3.056 3.056 0 013.048 3.048 3.056 3.056 0 01-3.048 3.047z" />
        </svg>
      {:else}
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 25 32">
          <path d="M21.333 10.667H19.81V7.619C19.81 3.429 16.38 0 12.19 0 8 0 4.571 3.429 4.571 7.619v3.048H3.048A3.056 3.056 0 000 13.714v15.238A3.056 3.056 0 003.048 32h18.285a3.056 3.056 0 003.048-3.048V13.714a3.056 3.056 0 00-3.048-3.047zM12.19 24.533a3.056 3.056 0 01-3.047-3.047 3.056 3.056 0 013.047-3.048 3.056 3.056 0 013.048 3.048 3.056 3.056 0 01-3.048 3.047zm4.724-13.866H7.467V7.619c0-2.59 2.133-4.724 4.723-4.724 2.591 0 4.724 2.133 4.724 4.724v3.048z" />
        </svg>
      {/if}
    </ControlButton>
  {/if}
  {@render children?.()}
  {@render after?.()}
</Panel>
