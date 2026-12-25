// @vitest-environment jsdom
import { flushSync } from 'svelte';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { BackgroundVariant, type Edge, type Node } from '../lib/index.js';
import CustomMiniMapNode from './fixtures/CustomMiniMapNode.svelte';
import FlowHarness, { type FlowHarnessHandle } from './fixtures/FlowHarness.svelte';
import ResizableNode from './fixtures/ResizableNode.svelte';
import {
  cleanupMounted,
  dispatchPointer,
  dispatchWheel,
  ensureWasmInit,
  mockElementRect,
  mockFlowLayout,
  mountFixture,
} from './helpers.js';

beforeAll(() => ensureWasmInit());
afterEach(() => cleanupMounted());

describe('subflows, layout & plugins', () => {
  it('computes parent-child absolute positions and moves child when parent moves', () => {
    let handle!: FlowHarnessHandle;
    const { target } = mountFixture(FlowHarness, {
      flowProps: {
        width: 800,
        height: 600,
        nodes: [
          { id: 'p', type: 'group', position: { x: 100, y: 80 }, data: { label: 'Parent' }, measured: { width: 300, height: 200 } },
          { id: 'c', parentId: 'p', position: { x: 20, y: 30 }, data: { label: 'Child' }, measured: { width: 80, height: 40 } },
        ],
        edges: [],
        autoPanOnNodeDrag: false,
      },
      onReady: (h) => {
        handle = h;
      },
    });

    const childEl = target.querySelector('.wasm-flow__node[data-id="c"]') as HTMLElement;
    const parentEl = target.querySelector('.wasm-flow__node[data-id="p"]') as HTMLElement;
    expect(parentEl.classList.contains('parent')).toBe(true);
    expect(childEl.style.transform).toBe('translate(120px, 110px)');
    expect(handle.flow.getInternalNode('c')?.internals.positionAbsolute).toEqual({ x: 120, y: 110 });

    mockFlowLayout(target, { nodes: { p: { x: 100, y: 80, width: 300, height: 200 } } });
    dispatchPointer(parentEl, 'pointerdown', { clientX: 110, clientY: 90 });
    dispatchPointer(document, 'pointermove', { clientX: 160, clientY: 130 });
    dispatchPointer(document, 'pointerup', { clientX: 160, clientY: 130 });

    expect(handle.flow.getNode('p')?.position).toEqual({ x: 150, y: 120 });
    expect(handle.flow.getInternalNode('c')?.internals.positionAbsolute).toEqual({ x: 170, y: 150 });
    expect(childEl.style.transform).toBe('translate(170px, 150px)');
  });

  it('clamps child inside parent when extent is "parent"', () => {
    let handle!: FlowHarnessHandle;
    const { target } = mountFixture(FlowHarness, {
      flowProps: {
        width: 800,
        height: 600,
        nodes: [
          { id: 'p', type: 'group', position: { x: 50, y: 50 }, data: { label: 'P' }, width: 200, height: 150, measured: { width: 200, height: 150 } },
          { id: 'c', parentId: 'p', extent: 'parent', position: { x: 10, y: 10 }, data: { label: 'C' }, measured: { width: 50, height: 30 } },
        ],
        edges: [],
        autoPanOnNodeDrag: false,
      },
      onReady: (h) => {
        handle = h;
      },
    });

    mockFlowLayout(target, { nodes: { c: { x: 60, y: 60, width: 50, height: 30 } } });
    const childEl = target.querySelector('.wasm-flow__node[data-id="c"]') as HTMLElement;

    dispatchPointer(childEl, 'pointerdown', { clientX: 70, clientY: 70 });
    dispatchPointer(document, 'pointermove', { clientX: 500, clientY: 500 });
    dispatchPointer(document, 'pointerup', { clientX: 500, clientY: 500 });

    expect(handle.flow.getNode('c')?.position).toEqual({ x: 150, y: 120 });
  });

  it('expands parent node when child with expandParent: true is dragged outside bounds', () => {
    let handle!: FlowHarnessHandle;
    const { target } = mountFixture(FlowHarness, {
      flowProps: {
        width: 800,
        height: 600,
        nodes: [
          { id: 'p', type: 'group', position: { x: 50, y: 50 }, data: { label: 'P' }, width: 200, height: 150, measured: { width: 200, height: 150 } },
          { id: 'c', parentId: 'p', expandParent: true, position: { x: 100, y: 80 }, data: { label: 'C' }, measured: { width: 80, height: 40 } },
        ],
        edges: [],
        autoPanOnNodeDrag: false,
      },
      onReady: (h) => {
        handle = h;
      },
    });

    mockFlowLayout(target, { nodes: { c: { x: 150, y: 130, width: 80, height: 40 } } });
    const childEl = target.querySelector('.wasm-flow__node[data-id="c"]') as HTMLElement;

    dispatchPointer(childEl, 'pointerdown', { clientX: 160, clientY: 140 });
    dispatchPointer(document, 'pointermove', { clientX: 300, clientY: 260 });
    dispatchPointer(document, 'pointerup', { clientX: 300, clientY: 260 });

    const parent = handle.flow.getNode('p')!;
    expect(parent.width ?? parent.measured?.width ?? 0).toBeGreaterThan(200);
    expect(parent.height ?? parent.measured?.height ?? 0).toBeGreaterThan(150);
  });

  it('orders z-index across basic, auto, and manual zIndexMode', () => {
    const baseNodes: Node[] = [
      { id: '1', position: { x: 0, y: 0 }, selected: true, zIndex: 5, data: { label: 'Sel' }, measured: { width: 100, height: 40 } },
      { id: '2', position: { x: 100, y: 0 }, zIndex: 2, data: { label: 'Unsel' }, measured: { width: 100, height: 40 } },
    ];

    let hBasic!: FlowHarnessHandle;
    mountFixture(FlowHarness, {
      flowProps: { width: 800, height: 600, zIndexMode: 'basic', nodes: baseNodes, edges: [] },
      onReady: (h) => {
        hBasic = h;
      },
    });
    const basicZ = hBasic.flow.getInternalNode('1')?.internals.z ?? 0;
    expect(basicZ).toBeGreaterThan(5);
    cleanupMounted();

    let hAuto!: FlowHarnessHandle;
    mountFixture(FlowHarness, {
      flowProps: {
        width: 800,
        height: 600,
        zIndexMode: 'auto',
        nodes: [
          { id: 'p', type: 'group', position: { x: 0, y: 0 }, data: { label: 'P' }, measured: { width: 200, height: 150 } },
          { id: 'c', parentId: 'p', position: { x: 10, y: 10 }, selected: true, data: { label: 'C' }, measured: { width: 80, height: 40 } },
        ],
        edges: [],
      },
      onReady: (h) => {
        hAuto = h;
      },
    });
    expect((hAuto.flow.getInternalNode('c')?.internals.z ?? 0)).toBeGreaterThan(
      hAuto.flow.getInternalNode('p')?.internals.z ?? 0,
    );
    cleanupMounted();

    let hManual!: FlowHarnessHandle;
    mountFixture(FlowHarness, {
      flowProps: { width: 800, height: 600, zIndexMode: 'manual', nodes: baseNodes, edges: [] },
      onReady: (h) => {
        hManual = h;
      },
    });
    expect(hManual.flow.getInternalNode('1')?.internals.z).toBe(5);
    expect(hManual.flow.getInternalNode('2')?.internals.z).toBe(2);
  });

  it('culls off-viewport nodes/edges with onlyRenderVisibleElements and reveals them on pan', async () => {
    let handle!: FlowHarnessHandle;
    const nodes: Node[] = [
      { id: 'in', position: { x: 50, y: 50 }, data: { label: 'In' }, measured: { width: 100, height: 40 } },
      { id: 'far', position: { x: 3000, y: 3000 }, data: { label: 'Far' }, measured: { width: 100, height: 40 } },
    ];
    const edges: Edge[] = [
      { id: 'e-in', source: 'in', target: 'in' },
      { id: 'e-far', source: 'far', target: 'far' },
    ];

    const { target } = mountFixture(FlowHarness, {
      flowProps: { width: 800, height: 600, onlyRenderVisibleElements: true, nodes, edges },
      onReady: (h) => {
        handle = h;
      },
    });

    handle.store.updateNodeMeasurements([
      { id: 'in', width: 100, height: 40, handleBounds: { source: [], target: [] }, force: true },
      { id: 'far', width: 100, height: 40, handleBounds: { source: [], target: [] }, force: true },
    ]);
    flushSync();

    expect(target.querySelector('.wasm-flow__node[data-id="in"]')).not.toBeNull();
    expect(target.querySelector('.wasm-flow__node[data-id="far"]')).toBeNull();
    expect(target.querySelector('.wasm-flow__edge[data-id="e-far"]')).toBeNull();

    await handle.flow.setViewport({ x: -2800, y: -2800, zoom: 1 });
    flushSync();

    expect(target.querySelector('.wasm-flow__node[data-id="far"]')).not.toBeNull();
    expect(target.querySelector('.wasm-flow__node[data-id="in"]')).toBeNull();
  });

  it('resizes node via NodeResizer enforcing min/max bounds and keepAspectRatio', () => {
    const onResizeStart = vi.fn();
    const onResize = vi.fn();
    const onResizeEnd = vi.fn();
    let handle!: FlowHarnessHandle;

    const { target } = mountFixture(FlowHarness, {
      flowProps: {
        width: 800,
        height: 600,
        nodeTypes: { res: ResizableNode },
        nodes: [
          {
            id: '1',
            type: 'res',
            selected: true,
            position: { x: 100, y: 100 },
            width: 100,
            height: 50,
            measured: { width: 100, height: 50 },
            data: {
              label: 'Resize',
              minWidth: 60,
              minHeight: 30,
              maxWidth: 160,
              maxHeight: 80,
              keepAspectRatio: true,
              onResizeStart,
              onResize,
              onResizeEnd,
            },
          },
        ],
        edges: [],
      },
      onReady: (h) => {
        handle = h;
      },
    });

    mockFlowLayout(target, { nodes: { '1': { x: 100, y: 100, width: 100, height: 50 } } });
    const brHandle = target.querySelector('[data-testid="wf__resize-control-handle-bottom-right"]') as HTMLElement;

    // Stretch far beyond max bounds
    dispatchPointer(brHandle, 'pointerdown', { clientX: 200, clientY: 150 });
    dispatchPointer(document, 'pointermove', { clientX: 400, clientY: 250 });
    dispatchPointer(document, 'pointerup', { clientX: 400, clientY: 250 });

    expect(onResizeStart).toHaveBeenCalledTimes(1);
    expect(onResize).toHaveBeenCalled();
    expect(onResizeEnd).toHaveBeenCalledTimes(1);

    const nMax = handle.flow.getNode('1')!;
    expect(nMax.width).toBeLessThanOrEqual(160);
    expect(nMax.height).toBeLessThanOrEqual(80);
    expect(nMax.width! / nMax.height!).toBeCloseTo(2, 1);

    // Shrink far below min bounds
    dispatchPointer(brHandle, 'pointerdown', { clientX: 260, clientY: 180 });
    dispatchPointer(document, 'pointermove', { clientX: 100, clientY: 100 });
    dispatchPointer(document, 'pointerup', { clientX: 100, clientY: 100 });

    const nMin = handle.flow.getNode('1')!;
    expect(nMin.width).toBeGreaterThanOrEqual(60);
    expect(nMin.height).toBeGreaterThanOrEqual(30);
  });

  it('controls NodeToolbar visibility for single, multi, and isVisible override', () => {
    let handle!: FlowHarnessHandle;
    const { target } = mountFixture(FlowHarness, {
      flowProps: {
        width: 800,
        height: 600,
        nodeTypes: { res: ResizableNode },
        nodes: [
          { id: '1', type: 'res', position: { x: 0, y: 0 }, data: { label: 'A' }, measured: { width: 100, height: 40 } },
          { id: '2', type: 'res', position: { x: 200, y: 0 }, data: { label: 'B' }, measured: { width: 100, height: 40 } },
          { id: '3', type: 'res', position: { x: 400, y: 0 }, data: { label: 'Forced', toolbarVisible: true }, measured: { width: 100, height: 40 } },
        ],
        edges: [],
      },
      onReady: (h) => {
        handle = h;
      },
    });

    const wrapper = target.querySelector('[data-testid="wf__wrapper"]')!;
    // Node 1 unselected -> hidden; Node 3 forced visible -> portaled to root
    expect(target.querySelector('[data-testid="ntoolbar-1"]')).toBeNull();
    const forcedToolbar = target.querySelector('[data-testid="ntoolbar-3"]')!;
    expect(forcedToolbar.closest('.wasm-flow__node-toolbar')?.parentElement).toBe(wrapper);

    // Select node 1 alone -> visible
    handle.store.handleNodeSelection('1');
    flushSync();
    expect(target.querySelector('[data-testid="ntoolbar-1"]')).not.toBeNull();

    // Multi-select node 1 & 2 -> node 1 toolbar hides
    handle.store.multiSelectionActive = true;
    handle.store.handleNodeSelection('2');
    flushSync();
    expect(target.querySelector('[data-testid="ntoolbar-1"]')).toBeNull();
    expect(target.querySelector('[data-testid="ntoolbar-2"]')).toBeNull();
  });

  it('supports MiniMap pan, zoom, inversePan, and custom nodeComponent rendering', () => {
    let handle!: FlowHarnessHandle;
    const { target } = mountFixture(FlowHarness, {
      flowProps: {
        width: 800,
        height: 600,
        nodes: [{ id: '1', position: { x: 0, y: 0 }, data: { label: 'A' }, measured: { width: 100, height: 40 } }],
        edges: [],
      },
      withMiniMap: true,
      miniMapProps: {
        pannable: true,
        zoomable: true,
        inversePan: true,
        zoomStep: 2,
        nodeComponent: CustomMiniMapNode,
      },
      onReady: (h) => {
        handle = h;
      },
    });

    const svg = target.querySelector('.wasm-flow__minimap-svg') as SVGSVGElement;
    mockElementRect(svg, { x: 0, y: 0, width: 200, height: 150 });
    expect(target.querySelector('[data-testid="mm-custom-1"]')).not.toBeNull();

    const beforePan = { ...handle.store.viewport };
    dispatchPointer(svg, 'pointerdown', { clientX: 50, clientY: 50 });
    dispatchPointer(document, 'pointermove', { clientX: 70, clientY: 60 });
    dispatchPointer(document, 'pointerup', { clientX: 70, clientY: 60 });
    expect(handle.store.viewport.x).not.toBe(beforePan.x);
    expect(handle.store.viewport.y).not.toBe(beforePan.y);

    const beforeZoom = handle.store.viewport.zoom;
    dispatchWheel(svg, { deltaY: -100 });
    expect(handle.store.viewport.zoom).not.toBe(beforeZoom);
  });

  it('wires Controls zoom, disabled limits, fitView, and interactive lock toggle', async () => {
    let handle!: FlowHarnessHandle;
    const { target } = mountFixture(FlowHarness, {
      flowProps: {
        width: 800,
        height: 600,
        minZoom: 0.5,
        maxZoom: 1.5,
        nodes: [{ id: '1', position: { x: 0, y: 0 }, data: { label: 'A' }, measured: { width: 200, height: 100 } }],
        edges: [],
      },
      withControls: true,
      onReady: (h) => {
        handle = h;
      },
    });

    const zoomInBtn = target.querySelector('.wasm-flow__controls-zoomin') as HTMLButtonElement;
    const zoomOutBtn = target.querySelector('.wasm-flow__controls-zoomout') as HTMLButtonElement;
    const fitViewBtn = target.querySelector('.wasm-flow__controls-fitview') as HTMLButtonElement;
    const lockBtn = target.querySelector('.wasm-flow__controls-interactive') as HTMLButtonElement;

    await handle.flow.setZoom(1.5);
    flushSync();
    expect(zoomInBtn.disabled).toBe(true);

    await handle.flow.setZoom(0.5);
    flushSync();
    expect(zoomOutBtn.disabled).toBe(true);

    fitViewBtn.click();
    flushSync();
    expect(handle.store.viewport.zoom).toBeGreaterThan(0.5);

    lockBtn.click();
    flushSync();
    expect(handle.store.nodesDraggable).toBe(false);
    expect(handle.store.nodesConnectable).toBe(false);
    expect(handle.store.elementsSelectable).toBe(false);

    lockBtn.click();
    flushSync();
    expect(handle.store.nodesDraggable).toBe(true);
  });

  it('renders Background Dots/Lines/Cross variants with colors and ViewportPortal targets', () => {
    for (const [variant, cls] of [
      [BackgroundVariant.Dots, 'dots'],
      [BackgroundVariant.Lines, 'lines'],
      [BackgroundVariant.Cross, 'cross'],
    ] as const) {
      const { target } = mountFixture(FlowHarness, {
        flowProps: { width: 800, height: 600, nodes: [], edges: [] },
        withBackground: true,
        backgroundProps: { variant, bgColor: '#111', patternColor: '#222', gap: [24, 16] },
        withPortals: true,
        withPanel: true,
      });
      const bg = target.querySelector('[data-testid="wf__background"]') as SVGSVGElement;
      expect(bg.getAttribute('style')).toContain('--xy-background-color-props: #111');
      expect(bg.getAttribute('style')).toContain('--xy-background-pattern-color-props: #222');
      expect(target.querySelector(`.wasm-flow__background-pattern.${cls}`)).not.toBeNull();
      expect(target.querySelector('.wasm-flow__viewport-front [data-testid="harness-front"]')?.textContent).toBe('F');
      expect(target.querySelector('.wasm-flow__viewport-back [data-testid="harness-back"]')?.textContent).toBe('B');
      expect(target.querySelector('[data-testid="harness-panel"]')?.textContent).toBe('P');
      cleanupMounted();
    }
  });
});
