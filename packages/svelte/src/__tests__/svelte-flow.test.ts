// @vitest-environment jsdom
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { flushSync, mount, unmount } from 'svelte';
import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import {
  BackgroundVariant,
  initWasmSync,
  MarkerType,
  WasmFlow,
  type Edge,
  type Node,
} from '../lib/index.js';
import TestFlowApp from './fixtures/TestFlowApp.svelte';

beforeAll(() => {
  const wasmBytes = readFileSync(
    resolve(import.meta.dirname, '../../../system/pkg/wasmflow_wasm_bg.wasm'),
  );
  initWasmSync(wasmBytes);
});

const mounted: Array<Record<string, unknown>> = [];

afterEach(() => {
  while (mounted.length > 0) {
    const app = mounted.pop()!;
    unmount(app);
  }
  document.body.innerHTML = '';
});

describe('@wasmflow-rs/svelte component & plugin rendering', () => {
  it('renders SvelteFlow with built-in/custom nodes, all 5 edge types, markers, Background, Controls, MiniMap, Panel, ViewportPortal, NodeResizer, NodeToolbar, EdgeToolbar, and hooks', async () => {
    const target = document.createElement('div');
    document.body.appendChild(target);

    const nodes: Node[] = [
      { id: '1', type: 'input', position: { x: 0, y: 0 }, data: { label: 'InputNode' }, measured: { width: 150, height: 40 } },
      { id: '2', type: 'custom', position: { x: 200, y: 120 }, data: { label: 'CustomNode' }, measured: { width: 150, height: 60 }, selected: true },
      { id: '3', type: 'default', position: { x: 400, y: 120 }, data: { label: 'DefaultNode' }, measured: { width: 150, height: 40 } },
      { id: '4', type: 'output', position: { x: 600, y: 120 }, data: { label: 'OutputNode' }, measured: { width: 150, height: 40 } },
      { id: '5', type: 'group', position: { x: 0, y: 240 }, data: { label: 'GroupNode' }, measured: { width: 200, height: 100 } },
    ];
    const edges: Edge[] = [
      { id: 'e1-2', source: '1', target: '2', type: 'default', label: 'Bezier', animated: true, markerEnd: { type: MarkerType.ArrowClosed } },
      { id: 'e2-3', source: '2', target: '3', type: 'simplebezier', markerStart: { type: MarkerType.Arrow } },
      { id: 'e3-4', source: '3', target: '4', type: 'smoothstep' },
      { id: 'e1-3', source: '1', target: '3', type: 'step' },
      { id: 'e1-4', source: '1', target: '4', type: 'straight' },
      { id: 'e2-5', source: '2', target: '5', type: 'customEdge', label: 'Custom' },
    ];

    let probeSnap: Record<string, unknown> = {};
    const app = mount(TestFlowApp, {
      target,
      props: {
        nodes,
        edges,
        bgVariant: BackgroundVariant.Dots,
        colorMode: 'dark',
        onSnapshot: (snap: Record<string, unknown>) => {
          probeSnap = snap;
        },
      },
    });
    mounted.push(app);
    flushSync();

    // Wrapper & color mode
    const wrapper = target.querySelector('[data-testid="wf__wrapper"]');
    expect(wrapper).not.toBeNull();
    expect(wrapper?.classList.contains('dark')).toBe(true);

    // All 5 nodes rendered (built-in + custom)
    expect(target.querySelectorAll('.wasm-flow__node')).toHaveLength(5);
    expect(target.querySelector('[data-testid="custom-label"]')?.textContent).toBe('CustomNode');

    // Handles rendered on built-in & custom nodes
    expect(target.querySelectorAll('.wasm-flow__handle').length).toBeGreaterThanOrEqual(6);

    // NodeResizer (4 lines + 4 handles) rendered on selected custom node
    expect(target.querySelectorAll('.wasm-flow__resize-control.line')).toHaveLength(4);
    expect(target.querySelectorAll('.wasm-flow__resize-control.handle')).toHaveLength(4);

    // NodeToolbar portaled into root
    expect(target.querySelector('[data-testid="custom-toolbar"]')?.textContent).toBe('Toolbar:CustomNode');
    expect(target.querySelector('.wasm-flow__node-toolbar')?.parentElement).toBe(wrapper);

    // All 6 edges rendered + markers + edge labels + edge toolbar + reconnect anchors
    expect(target.querySelectorAll('.wasm-flow__edge')).toHaveLength(6);
    expect(target.querySelectorAll('.wasm-flow__edge-path')).toHaveLength(6);
    expect(target.querySelectorAll('.wasm-flow__arrowhead').length).toBeGreaterThanOrEqual(2);
    expect(target.querySelector('[data-testid="edge-toolbar-e2-5"]')?.textContent).toBe('ET:e2-5');
    expect(target.querySelectorAll('.wasm-flow__edgeupdater')).toHaveLength(2);
    expect(target.querySelectorAll('.wasm-flow__edge-label').length).toBeGreaterThanOrEqual(2);

    // Plugins
    expect(target.querySelector('[data-testid="wf__background"]')).not.toBeNull();
    expect(target.querySelector('.wasm-flow__background-pattern.dots')).not.toBeNull();
    expect(target.querySelector('[data-testid="wf__controls"]')).not.toBeNull();
    expect(target.querySelector('.wasm-flow__controls.horizontal')).not.toBeNull();
    expect(target.querySelector('.custom-ctrl-btn')).not.toBeNull();
    expect(target.querySelector('[data-testid="wf__minimap"]')).not.toBeNull();
    expect(target.querySelectorAll('.wasm-flow__minimap-node')).toHaveLength(5);
    expect(target.querySelector('.wasm-flow__minimap-mask')).not.toBeNull();
    expect(target.querySelector('[data-testid="hud-panel"]')?.textContent).toBe('HUD');

    // ViewportPortal targets
    expect(target.querySelector('.wasm-flow__viewport-front [data-testid="portal-front"]')?.textContent).toBe('Front');
    expect(target.querySelector('.wasm-flow__viewport-back [data-testid="portal-back"]')?.textContent).toBe('Back');

    // A11y & Attribution
    expect(target.querySelector('#wasm-flow__node-desc-test-flow')).not.toBeNull();
    expect(target.querySelector('#wasm-flow__edge-desc-test-flow')).not.toBeNull();
    expect(target.querySelector('.wasm-flow__attribution')).not.toBeNull();

    // Hooks probe verified real WASM store data
    expect(probeSnap.storeFlowId).toBe('test-flow');
    expect(probeSnap.nodeCount).toBe(5);
    expect(probeSnap.edgeCount).toBe(6);
    expect(probeSnap.firstNodeLabel).toBe('InputNode');
    expect(probeSnap.firstEdgeId).toBe('e1-2');
    expect(probeSnap.nodeDataLabel).toBe('InputNode');
    expect(probeSnap.nodesDataCount).toBe(2);
    expect(probeSnap.edgeDataId).toBe('e1-2');
    expect(probeSnap.hasInternalNode).toBe(true);
    expect(probeSnap.nodesInitialized).toBe(true);
    expect(probeSnap.viewportInitialized).toBe(true);
    expect(probeSnap.initialized).toBe(true);
    expect(probeSnap.nodeConnCount).toBe(3);
    expect(probeSnap.hasUpdateInternals).toBe(true);
    expect(probeSnap.objectNodes).toBe(5);
    expect(probeSnap.boundsWidth).toBe(350);

    // Controls zoom-in button triggers real store zoom update
    const zoomInBtn = target.querySelector('.wasm-flow__controls-zoomin') as HTMLButtonElement;
    zoomInBtn.click();
    flushSync();
    expect((probeSnap.zoom as number)).toBeCloseTo(1.2, 5);

    // Controls lock toggle flips interactive icons
    const lockBtn = target.querySelector('.wasm-flow__controls-interactive') as HTMLButtonElement;
    const beforePath = lockBtn.querySelector('path')?.getAttribute('d');
    lockBtn.click();
    flushSync();
    const afterPath = lockBtn.querySelector('path')?.getAttribute('d');
    expect(afterPath).not.toBe(beforePath);

    // ConnectionLine, UserSelection, and NodesSelection overlays render cleanly
    (probeSnap.triggerConnection as () => void)();
    (probeSnap.triggerSelectionRect as () => void)();
    (probeSnap.setStoreSelection as (ids: string[]) => void)(['1', '2']);
    flushSync();
    expect(target.querySelector('.wasm-flow__connectionline')).not.toBeNull();
    expect(target.querySelector('.wasm-flow__selection')).not.toBeNull();
    expect(target.querySelector('.wasm-flow__nodesselection-rect')).not.toBeNull();

    // KeyHandler Escape clears selection and connection
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    flushSync();
    expect(target.querySelector('.wasm-flow__connectionline')).toBeNull();
    expect(target.querySelector('.wasm-flow__nodesselection-rect')).toBeNull();

    // addNodes / deleteElements round-trip via useSvelteFlow
    const roundTrip = await (probeSnap.addAndDeleteNode as () => Promise<{ added: boolean; deleted: boolean }>)();
    expect(roundTrip).toEqual({ added: true, deleted: true });
  });

  it('supports WasmFlow alias and Background lines/cross variants', () => {
    const target = document.createElement('div');
    document.body.appendChild(target);

    const app = mount(WasmFlow, {
      target,
      props: {
        width: 400,
        height: 300,
        nodes: [{ id: 'a', position: { x: 0, y: 0 }, data: { label: 'AliasNode' } }],
        edges: [],
      },
    });
    mounted.push(app);
    flushSync();

    expect(target.querySelector('.wasm-flow__node')?.textContent?.trim()).toBe('AliasNode');

    const linesTarget = document.createElement('div');
    document.body.appendChild(linesTarget);
    const linesApp = mount(TestFlowApp, {
      target: linesTarget,
      props: {
        nodes: [],
        edges: [],
        bgVariant: BackgroundVariant.Cross,
      },
    });
    mounted.push(linesApp);
    flushSync();
    expect(linesTarget.querySelector('.wasm-flow__background-pattern.cross')).not.toBeNull();
  });
});
