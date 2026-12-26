<script lang="ts">
  import { WasmMinimap, type MiniMapNodeRect, type MiniMapViewport } from '@wasmflow-rs/system';
  import Panel from '../../container/Panel/Panel.svelte';
  import { useSvelteFlowStore } from '../../store/index.js';
  import { mergeStyles } from '../../utils/index.js';
  import MiniMapNode from './MiniMapNode.svelte';
  import type { GetMiniMapNodeAttribute, MiniMapProps } from './types.js';

  let {
    bgColor,
    nodeColor,
    nodeStrokeColor,
    nodeClass,
    nodeBorderRadius = 5,
    nodeStrokeWidth = 2,
    nodeComponent: NodeComponent = MiniMapNode,
    maskColor,
    maskStrokeColor,
    maskStrokeWidth = 1,
    position = 'bottom-right',
    class: className,
    style,
    ariaLabel,
    width = 200,
    height = 150,
    offsetScale = 5,
    pannable = false,
    zoomable = false,
    inversePan = false,
    zoomStep = 1,
    ...rest
  }: MiniMapProps = $props();

  const store = useSvelteFlowStore();
  let svgEl = $state<SVGSVGElement | null>(null);
  let controller: WasmMinimap | null = null;

  const minimapNodes = $derived.by<MiniMapNodeRect[]>(() => {
    void store.nodes;
    void store.internalNodes;
    return store.engine.getMiniMapNodes() as MiniMapNodeRect[];
  });

  const layout = $derived.by<MiniMapViewport>(() => {
    void store.nodes;
    void store.internalNodes;
    void store.viewport;
    void store.width;
    void store.height;
    return store.engine.computeMiniMapViewport(width, height, offsetScale) as MiniMapViewport;
  });

  const panelStyle = $derived(
    mergeStyles(
      bgColor ? `--xy-minimap-background-color-props: ${bgColor}` : undefined,
      maskColor ? `--xy-minimap-mask-background-color-props: ${maskColor}` : undefined,
      maskStrokeColor ? `--xy-minimap-mask-stroke-color-props: ${maskStrokeColor}` : undefined,
      maskStrokeWidth !== undefined ? `--xy-minimap-mask-stroke-width-props: ${maskStrokeWidth}` : undefined,
      style,
    ),
  );

  function resolveAttr(attr: string | GetMiniMapNodeAttribute | undefined, id: string): string | undefined {
    if (!attr) return undefined;
    if (typeof attr === 'string') return attr;
    const node = store.nodeLookup.get(id)?.internals.userNode;
    return node ? attr(node) : undefined;
  }

  $effect(() => {
    const el = svgEl;
    if (!el) return;
    const instance = new WasmMinimap(el, store.engine);
    controller = instance;
    return () => {
      instance.destroy();
      if (controller === instance) {
        controller = null;
      }
    };
  });

  $effect(() => {
    controller?.update({
      pannable,
      zoomable,
      inversePan,
      zoomStep,
      getViewScale: () => layout.viewScale,
      onViewportChange: (vp) => {
        store.viewport = vp;
      },
    });
  });
</script>

<Panel
  {position}
  class={['wasm-flow__minimap', className]}
  style={panelStyle}
  data-testid="wf__minimap"
  {...rest}
>
  <svg
    bind:this={svgEl}
    {width}
    {height}
    viewBox={layout.viewBox}
    class={['wasm-flow__minimap-svg', { pannable, zoomable }]}
    role="img"
    aria-label={ariaLabel === null ? undefined : (ariaLabel ?? store.ariaLabelConfig['minimap.ariaLabel'])}
  >
    {#each minimapNodes as nodeRect (nodeRect.id)}
      <NodeComponent
        id={nodeRect.id}
        x={nodeRect.x}
        y={nodeRect.y}
        width={nodeRect.width}
        height={nodeRect.height}
        borderRadius={nodeBorderRadius}
        selected={nodeRect.selected}
        color={resolveAttr(nodeColor, nodeRect.id)}
        strokeColor={resolveAttr(nodeStrokeColor, nodeRect.id)}
        class={resolveAttr(nodeClass, nodeRect.id)}
        strokeWidth={nodeStrokeWidth}
      />
    {/each}
    <path
      class="wasm-flow__minimap-mask"
      d={layout.maskPath}
      fill-rule="evenodd"
      pointer-events="none"
    />
  </svg>
</Panel>
