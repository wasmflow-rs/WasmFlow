// @vitest-environment jsdom
import { defineComponent, h, nextTick } from 'vue';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import {
  Background,
  Controls,
  MiniMap,
  NodeResizeControl,
  NodeResizer,
  NodeToolbar,
  Panel,
  Position,
  ResizeControlVariant,
  ViewportPortal,
  type Edge,
  type Node,
} from '../index';
import { dispatchMouse, dispatchPointer, dispatchWheel, ensureWasm, makeRect, mountFlow } from './helpers';

beforeAll(() => {
  ensureWasm();
});

describe('@wasmflow-rs/vue subflows, layout & plugins', () => {
  it('computes nested parentId absolute positions, drags children with parents, and clears isParent on detach', async () => {
    const flow = await mountFlow({
      nodes: [
        { id: 'parent', type: 'group', position: { x: 100, y: 100 }, data: {}, measured: { width: 300, height: 200 } },
        { id: 'child', parentId: 'parent', position: { x: 40, y: 30 }, data: {}, measured: { width: 80, height: 40 } },
      ],
      nodeDragThreshold: 0,
    });

    expect(flow.instance.getInternalNode('parent')?.internals.isParent).toBe(true);
    expect(flow.instance.getInternalNode('child')?.internals.positionAbsolute).toEqual({ x: 140, y: 130 });

    const parentEl = flow.container.querySelector('.wasm-flow__node[data-id="parent"]') as HTMLElement;
    dispatchPointer(parentEl, 'pointerdown', { clientX: 110, clientY: 110 });
    dispatchPointer(document, 'pointermove', { clientX: 160, clientY: 140 });
    dispatchPointer(document, 'pointerup', { clientX: 160, clientY: 140, buttons: 0 });
    await nextTick();

    expect(flow.instance.getNode('parent')?.position).toEqual({ x: 150, y: 130 });
    expect(flow.instance.getInternalNode('child')?.internals.positionAbsolute).toEqual({ x: 190, y: 160 });

    // Detach child -> parent is no longer marked isParent
    flow.instance.updateNode('child', { parentId: undefined });
    await nextTick();
    expect(flow.instance.getInternalNode('parent')?.internals.isParent).toBe(false);
    flow.unmount();
  });

  it('clamps child node inside parent bounds when extent="parent"', async () => {
    const flow = await mountFlow({
      nodes: [
        { id: 'p', type: 'group', position: { x: 0, y: 0 }, data: {}, measured: { width: 200, height: 150 } },
        {
          id: 'c',
          parentId: 'p',
          extent: 'parent',
          position: { x: 20, y: 20 },
          data: {},
          measured: { width: 50, height: 40 },
        },
      ],
      nodeDragThreshold: 0,
    });

    const childEl = flow.container.querySelector('.wasm-flow__node[data-id="c"]') as HTMLElement;
    dispatchPointer(childEl, 'pointerdown', { clientX: 30, clientY: 30 });
    dispatchPointer(document, 'pointermove', { clientX: 400, clientY: 400 });
    dispatchPointer(document, 'pointerup', { clientX: 400, clientY: 400, buttons: 0 });
    await nextTick();

    expect(flow.instance.getNode('c')?.position).toEqual({ x: 150, y: 110 });

    dispatchPointer(childEl, 'pointerdown', { clientX: 160, clientY: 120 });
    dispatchPointer(document, 'pointermove', { clientX: -100, clientY: -100 });
    dispatchPointer(document, 'pointerup', { clientX: -100, clientY: -100, buttons: 0 });
    await nextTick();

    expect(flow.instance.getNode('c')?.position).toEqual({ x: 0, y: 0 });
    flow.unmount();
  });

  it('expands parent dimensions when dragging a child with expandParent=true', async () => {
    const flow = await mountFlow({
      nodes: [
        { id: 'p', type: 'group', position: { x: 100, y: 100 }, data: {}, width: 200, height: 150, measured: { width: 200, height: 150 } },
        {
          id: 'c',
          parentId: 'p',
          expandParent: true,
          position: { x: 120, y: 80 },
          data: {},
          measured: { width: 60, height: 40 },
        },
      ],
      nodeDragThreshold: 0,
    });

    const childEl = flow.container.querySelector('.wasm-flow__node[data-id="c"]') as HTMLElement;
    dispatchPointer(childEl, 'pointerdown', { clientX: 230, clientY: 190 });
    dispatchPointer(document, 'pointermove', { clientX: 330, clientY: 260 });
    dispatchPointer(document, 'pointerup', { clientX: 330, clientY: 260, buttons: 0 });
    await nextTick();

    const parent = flow.instance.getNode('p')!;
    expect(parent.measured?.width ?? parent.width ?? 0).toBeGreaterThanOrEqual(280);
    expect(parent.measured?.height ?? parent.height ?? 0).toBeGreaterThanOrEqual(190);
    flow.unmount();
  });

  it('computes z-indices according to zIndexMode (basic, auto, manual) and elevate options', async () => {
    const nodes: Node[] = [
      { id: 'a', position: { x: 0, y: 0 }, data: {}, zIndex: 5, selected: true, measured: { width: 100, height: 40 } },
      { id: 'b', position: { x: 200, y: 0 }, data: {}, zIndex: 2, measured: { width: 100, height: 40 } },
      { id: 'p', type: 'group', position: { x: 0, y: 100 }, data: {}, measured: { width: 200, height: 150 } },
      { id: 'c', parentId: 'p', position: { x: 10, y: 10 }, data: {}, measured: { width: 60, height: 40 } },
    ];
    const edges: Edge[] = [{ id: 'ea-b', source: 'a', target: 'b', selected: true }];

    const basicFlow = await mountFlow({ nodes, edges, zIndexMode: 'basic', elevateNodesOnSelect: true, elevateEdgesOnSelect: true });
    expect(basicFlow.instance.getInternalNode('a')!.internals.z).toBeGreaterThan(basicFlow.instance.getInternalNode('b')!.internals.z);
    expect(basicFlow.instance.getInternalNode('c')!.internals.z).toBeGreaterThan(basicFlow.instance.getInternalNode('p')!.internals.z);
    expect(basicFlow.store.edgeGeometries.get('ea-b')?.zIndex).toBeGreaterThan(0);
    basicFlow.unmount();

    const autoFlow = await mountFlow({ nodes, edges, zIndexMode: 'auto', elevateNodesOnSelect: true });
    expect(autoFlow.instance.getInternalNode('a')!.internals.z).toBeGreaterThan(autoFlow.instance.getInternalNode('b')!.internals.z);
    autoFlow.unmount();

    const manualFlow = await mountFlow({ nodes, edges, zIndexMode: 'manual', elevateNodesOnSelect: true });
    expect(manualFlow.instance.getInternalNode('a')!.internals.z).toBe(5);
    expect(manualFlow.instance.getInternalNode('b')!.internals.z).toBe(2);
    manualFlow.unmount();
  });

  it('culls off-screen elements when onlyRenderVisibleElements=true and reveals them after panning', async () => {
    const flow = await mountFlow({
      nodes: [
        { id: 'vis', position: { x: 50, y: 50 }, data: {}, measured: { width: 100, height: 40 } },
        { id: 'far', position: { x: 3000, y: 3000 }, data: {}, measured: { width: 100, height: 40 } },
      ],
      edges: [{ id: 'e-far', source: 'vis', target: 'far' }],
      onlyRenderVisibleElements: true,
      defaultViewport: { x: 0, y: 0, zoom: 1 },
    });

    expect(flow.container.querySelector('.wasm-flow__node[data-id="vis"]')).not.toBeNull();
    expect(flow.container.querySelector('.wasm-flow__node[data-id="far"]')).toBeNull();

    flow.instance.syncViewport({ x: -2800, y: -2800, zoom: 1 });
    await nextTick();
    expect(flow.container.querySelector('.wasm-flow__node[data-id="far"]')).not.toBeNull();
    expect(flow.container.querySelector('.wasm-flow__node[data-id="vis"]')).toBeNull();
    flow.unmount();
  });

  it('resizes nodes interactively with NodeResizer & ResizeControl respecting min/max, keepAspectRatio, and shouldResize', async () => {
    const onResizeStart = vi.fn();
    const onResize = vi.fn();
    const onResizeEnd = vi.fn();

    const ResizableNode = defineComponent({
      setup() {
        return () =>
          h('div', [
            h(NodeResizer, {
              isVisible: true,
              minWidth: 120,
              maxWidth: 250,
              minHeight: 60,
              maxHeight: 200,
              keepAspectRatio: true,
              onResizeStart,
              onResize,
              onResizeEnd,
            }),
          ]);
      },
    });

    const flow = await mountFlow({
      nodes: [{ id: 'r1', type: 'res', position: { x: 0, y: 0 }, width: 150, height: 100, measured: { width: 150, height: 100 }, data: {} }],
      nodeTypes: { res: ResizableNode },
    });

    const handle = flow.container.querySelector('.wasm-flow__resize-control.bottom.right.handle') as HTMLElement;
    expect(handle).not.toBeNull();

    dispatchPointer(handle, 'pointerdown', { clientX: 150, clientY: 100 });
    dispatchPointer(document, 'pointermove', { clientX: 225, clientY: 150 });
    dispatchPointer(document, 'pointerup', { clientX: 225, clientY: 150, buttons: 0 });
    await nextTick();

    expect(onResizeStart).toHaveBeenCalledTimes(1);
    expect(onResize).toHaveBeenCalled();
    expect(onResizeEnd).toHaveBeenCalledTimes(1);
    const updated = flow.instance.getNode('r1')!;
    expect(updated.width ?? updated.measured?.width).toBeCloseTo(225, 0);
    expect(updated.height ?? updated.measured?.height).toBeCloseTo(150, 0);

    // Drag beyond maxWidth -> clamped to 250
    dispatchPointer(handle, 'pointerdown', { clientX: 225, clientY: 150 });
    dispatchPointer(document, 'pointermove', { clientX: 500, clientY: 500 });
    dispatchPointer(document, 'pointerup', { clientX: 500, clientY: 500, buttons: 0 });
    await nextTick();
    expect(flow.instance.getNode('r1')!.width ?? 0).toBeLessThanOrEqual(250 + 1e-6);
    flow.unmount();

    // shouldResize returning false prevents resize
    const denyResize = vi.fn(() => false);
    const flow2 = await mountFlow(
      {
        nodes: [{ id: 'r2', position: { x: 0, y: 0 }, width: 100, height: 80, measured: { width: 100, height: 80 }, data: {} }],
      },
      () => [
        h(NodeResizeControl, {
          nodeId: 'r2',
          position: 'bottom-right',
          variant: ResizeControlVariant.Handle,
          shouldResize: denyResize,
        }),
      ],
    );
    const h2 = flow2.container.querySelector('.wasm-flow__resize-control.bottom.right') as HTMLElement;
    dispatchPointer(h2, 'pointerdown', { clientX: 100, clientY: 80 });
    dispatchPointer(document, 'pointermove', { clientX: 180, clientY: 140 });
    dispatchPointer(document, 'pointerup', { clientX: 180, clientY: 140, buttons: 0 });
    await nextTick();
    expect(denyResize).toHaveBeenCalled();
    expect(flow2.instance.getNode('r2')!.width).toBe(100);
    flow2.unmount();
  });

  it('controls NodeToolbar visibility for single selection, multi-selection, nodeId array, and explicit isVisible', async () => {
    const flow = await mountFlow(
      {
        nodes: [
          { id: '1', position: { x: 100, y: 100 }, data: {}, measured: { width: 100, height: 40 } },
          { id: '2', position: { x: 300, y: 100 }, data: {}, measured: { width: 100, height: 40 } },
        ],
      },
      () => [
        h(NodeToolbar, { nodeId: '1', position: Position.Bottom, align: 'start', offset: 12 }, () =>
          h('span', { class: 'tb-single' }, 'Single'),
        ),
        h(NodeToolbar, { nodeId: ['1', '2'], isVisible: true }, () =>
          h('span', { class: 'tb-multi' }, 'Multi'),
        ),
      ],
    );

    // Single toolbar hidden initially; explicit multi toolbar visible
    expect(flow.container.querySelector('.tb-single')).toBeNull();
    expect(flow.container.querySelector('.tb-multi')).not.toBeNull();

    // Select node 1 -> single toolbar appears
    flow.instance.addSelectedNodes(['1']);
    await nextTick();
    expect(flow.container.querySelector('.tb-single')).not.toBeNull();

    // Select both nodes -> single toolbar hides again
    flow.store.multiSelectionActive = true;
    flow.instance.addSelectedNodes(['2']);
    await nextTick();
    expect(flow.container.querySelector('.tb-single')).toBeNull();
    flow.unmount();
  });

  it('handles MiniMap pan, zoom, inversePan, SVG click, and custom node slots', async () => {
    const onMapClick = vi.fn();
    const flow = await mountFlow(
      {
        nodes: [
          { id: 'a', type: 'custom', position: { x: 0, y: 0 }, data: {}, measured: { width: 100, height: 50 } },
          { id: 'b', position: { x: 400, y: 300 }, data: {}, measured: { width: 100, height: 50 } },
        ],
        minZoom: 0.2,
        maxZoom: 4,
      },
      () => [
        h(
          MiniMap,
          {
            pannable: true,
            zoomable: true,
            zoomStep: 2,
            onClick: onMapClick,
          },
          {
            'node-custom': (slotProps: any) =>
              h('circle', { class: 'custom-mm-node', cx: slotProps.position.x, cy: slotProps.position.y, r: 10 }),
          },
        ),
      ],
      {
        rectResolver: (el) => (el.classList.contains('wasm-flow__minimap-svg') ? makeRect(600, 450, 200, 150) : null),
      },
    );

    const svg = flow.container.querySelector('.wasm-flow__minimap-svg') as SVGSVGElement;
    expect(svg.querySelector('.custom-mm-node')).not.toBeNull();

    const beforeVp = flow.instance.getViewport();
    dispatchPointer(svg, 'pointerdown', { clientX: 650, clientY: 500 });
    dispatchPointer(document, 'pointermove', { clientX: 670, clientY: 520 });
    dispatchPointer(document, 'pointerup', { clientX: 670, clientY: 520, buttons: 0 });
    await nextTick();
    expect(flow.instance.getViewport().x).not.toBe(beforeVp.x);

    const zoomBefore = flow.instance.getViewport().zoom;
    dispatchWheel(svg, { deltaY: -100, deltaMode: 0 });
    await nextTick();
    expect(flow.instance.getViewport().zoom).not.toBe(zoomBefore);

    dispatchMouse(svg, 'click', { clientX: 700, clientY: 525 });
    expect(onMapClick).toHaveBeenCalledTimes(1);
    expect(Number.isFinite(onMapClick.mock.calls[0][0].position.x)).toBe(true);
    flow.unmount();
  });

  it('handles Controls zoomIn, zoomOut, fitView, interactive toggle, and disabled bounds', async () => {
    const onInteractionChange = vi.fn();
    const onFitView = vi.fn();
    const flow = await mountFlow(
      {
        nodes: [{ id: '1', position: { x: 0, y: 0 }, data: {}, measured: { width: 100, height: 40 } }],
        minZoom: 0.5,
        maxZoom: 2,
      },
      () => [h(Controls, { orientation: 'horizontal', onInteractionChange, onFitView })],
    );

    expect(flow.container.querySelector('.wasm-flow__controls.horizontal')).not.toBeNull();

    const zoomInBtn = flow.container.querySelector('.wasm-flow__controls-zoomin') as HTMLButtonElement;
    const zoomOutBtn = flow.container.querySelector('.wasm-flow__controls-zoomout') as HTMLButtonElement;
    const fitBtn = flow.container.querySelector('.wasm-flow__controls-fitview') as HTMLButtonElement;
    const lockBtn = flow.container.querySelector('.wasm-flow__controls-interactive') as HTMLButtonElement;

    fitBtn.click();
    expect(onFitView).toHaveBeenCalledTimes(1);

    lockBtn.click();
    await nextTick();
    expect(onInteractionChange).toHaveBeenCalledWith(false);
    expect(flow.store.nodesDraggable).toBe(false);
    expect(flow.store.nodesConnectable).toBe(false);
    expect(flow.store.elementsSelectable).toBe(false);

    lockBtn.click();
    await nextTick();
    expect(onInteractionChange).toHaveBeenCalledWith(true);

    await flow.instance.zoomTo(2);
    await nextTick();
    expect(zoomInBtn.disabled).toBe(true);

    await flow.instance.zoomTo(0.5);
    await nextTick();
    expect(zoomOutBtn.disabled).toBe(true);
    flow.unmount();
  });

  it('renders Background variants with negative offsets/custom colors, ViewportPortal, and Panel positions', async () => {
    const flow = await mountFlow(
      {
        id: 'bg-test',
        nodes: [{ id: '1', position: { x: 0, y: 0 }, data: {}, measured: { width: 100, height: 40 } }],
      },
      () => [
        h(Background, { id: 'd', variant: 'dots', gap: [24, 16], size: 2, offset: -10, color: '#111', bgColor: '#eee' }),
        h(Background, { id: 'l', variant: 'lines', lineWidth: 2 }),
        h(Background, { id: 'c', variant: 'cross', size: 8 }),
        h(ViewportPortal, null, () => h('div', { class: 'portal-marker' }, 'P')),
        h(Panel, { position: 'top-center' }, () => 'TC'),
        h(Panel, { position: 'bottom-center' }, () => 'BC'),
      ],
    );

    const bgDots = flow.container.querySelector('.wasm-flow__background') as SVGElement;
    expect(bgDots.style.getPropertyValue('--xy-background-color-props')).toBe('#eee');
    expect(bgDots.style.getPropertyValue('--xy-background-pattern-color-props')).toBe('#111');
    expect(flow.container.querySelector('#pattern-bg-testd')).not.toBeNull();
    expect(flow.container.querySelector('#pattern-bg-testl')).not.toBeNull();
    expect(flow.container.querySelector('#pattern-bg-testc')).not.toBeNull();
    expect(flow.container.querySelector('.wasm-flow__viewport .wasm-flow__viewport-portal .portal-marker')).not.toBeNull();
    expect(flow.container.querySelector('.wasm-flow__panel.top.center')?.textContent).toBe('TC');
    expect(flow.container.querySelector('.wasm-flow__panel.bottom.center')?.textContent).toBe('BC');
    flow.unmount();
  });
});
