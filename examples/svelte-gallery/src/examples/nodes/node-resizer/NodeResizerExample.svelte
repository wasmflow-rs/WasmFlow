<script lang="ts">
  import {
    Background,
    Controls,
    Panel,
    SvelteFlow,
    type CoordinateExtent,
    type Edge,
    type Node,
    type NodeTypes,
  } from '@wasmflow-rs/svelte';
  import DefaultResizer from './DefaultResizer.svelte';
  import CustomResizer from './CustomResizer.svelte';
  import VerticalResizer from './VerticalResizer.svelte';
  import HorizontalResizer from './HorizontalResizer.svelte';
  import BottomRightResizer from './BottomRightResizer.svelte';
  import FixedExtentNode from './FixedExtentNode.svelte';
  import { resizerStore } from './store.svelte';
  import type { ExampleProps } from '../../types';

  let { colorMode }: ExampleProps = $props();

  const nodeTypes: NodeTypes = {
    defaultResizer: DefaultResizer,
    customResizer: CustomResizer,
    verticalResizer: VerticalResizer,
    horizontalResizer: HorizontalResizer,
    bottomRightResizer: BottomRightResizer,
    fixedExtent: FixedExtentNode,
  };

  const nodeStyle = 'border: 1px solid #475569; font-size: 11px; background-color: #e2e8f0; color: #0f172a;';
  const extent: CoordinateExtent = [
    [500, 350],
    [720, 460],
  ];

  let edges = $state.raw<Edge[]>([]);
  const initialNodes: Node[] = [
      { id: '1', type: 'defaultResizer', data: { label: 'default resizer' }, position: { x: 0, y: 0 }, style: nodeStyle },
      { id: '1a', type: 'defaultResizer', data: { label: 'min/max 100..200', minWidth: 100, minHeight: 80, maxWidth: 200, maxHeight: 200 }, position: { x: 0, y: 80 }, style: `${nodeStyle} width: 110px; height: 80px;` },
      { id: '1b', type: 'defaultResizer', data: { label: 'aspect ratio', keepAspectRatio: true, minWidth: 100, minHeight: 60, maxWidth: 400, maxHeight: 400 }, position: { x: 250, y: 0 }, style: `${nodeStyle} width: 174px; height: 123px;` },
      { id: '2', type: 'customResizer', data: { label: 'custom resize icon' }, position: { x: 0, y: 210 }, style: `${nodeStyle} width: 120px; height: 60px;` },
      { id: '3', type: 'verticalResizer', data: { label: 'vertical resizer' }, position: { x: 250, y: 210 }, style: nodeStyle },
      { id: '3a', type: 'verticalResizer', data: { label: 'vertical min/max', minHeight: 50, maxHeight: 200, keepAspectRatio: true }, position: { x: 420, y: 210 }, style: `${nodeStyle} height: 55px;` },
      { id: '4', type: 'horizontalResizer', data: { label: 'horizontal aspect ratio', keepAspectRatio: true, minHeight: 20, maxHeight: 80, maxWidth: 300 }, position: { x: 250, y: 310 }, style: nodeStyle },
      { id: '4a', type: 'horizontalResizer', data: { label: 'horizontal maxWidth', maxWidth: 300 }, position: { x: 250, y: 400 }, style: nodeStyle },
      { id: '5', type: 'defaultResizer', data: { label: 'Parent' }, position: { x: 740, y: 40 }, style: `${nodeStyle} width: 280px; height: 260px;` },
      { id: '5a', type: 'defaultResizer', data: { label: 'Child extent: parent' }, position: { x: 40, y: 40 }, parentId: '5', extent: 'parent', style: nodeStyle },
      { id: '5b', type: 'defaultResizer', data: { label: 'Child' }, position: { x: 100, y: 120 }, parentId: '5', style: nodeStyle },
      { id: '6', type: 'bottomRightResizer', data: { label: 'bottom-right horizontal' }, position: { x: 500, y: 20 }, style: nodeStyle },
      { id: '7', type: 'fixedExtent', data: { label: 'Fixed Extent', extent }, position: { x: 540, y: 380 }, extent },
    ];
  let nodes = $state.raw<Node[]>(initialNodes.reverse());

  let snapToGrid = $state(false);
</script>

<svelte:window
  onkeydown={(event) => {
    if (event.key === 'k') resizerStore.keepAspectRatio = true;
  }}
  onkeyup={(event) => {
    if (event.key === 'k') resizerStore.keepAspectRatio = false;
  }}
/>

<SvelteFlow
  bind:nodes
  bind:edges
  {colorMode}
  {nodeTypes}
  minZoom={0.2}
  maxZoom={5}
  snapGrid={snapToGrid ? [10, 10] : undefined}
  fitView
  nodeOrigin={[0.5, 0.5]}
>
  <Background />
  <Controls />
  <Panel position="bottom-right">
    <div class="hud-panel">
      <div class="hud-row">
        <button
          type="button"
          class={['btn', { primary: snapToGrid }]}
          onclick={() => {
            snapToGrid = !snapToGrid;
          }}
        >
          snapToGrid: {snapToGrid ? 'on' : 'off'}
        </button>
      </div>
      <span style="font-size: 11px; color: var(--text-muted);">
        Hold <code>k</code> to lock aspect ratio ({resizerStore.keepAspectRatio ? 'active' : 'off'}).
      </span>
    </div>
  </Panel>
</SvelteFlow>
