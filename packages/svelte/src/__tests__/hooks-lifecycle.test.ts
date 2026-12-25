// @vitest-environment jsdom
import { flushSync, mount, unmount } from 'svelte';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { SvelteFlow, type Edge, type Node, type SvelteFlowStore } from '../lib/index.js';
import ConnectionNode from './fixtures/ConnectionNode.svelte';
import FlowHarness, { type FlowHarnessHandle } from './fixtures/FlowHarness.svelte';
import ResizableNode from './fixtures/ResizableNode.svelte';
import {
  cleanupMounted,
  ensureWasmInit,
  flushRaf,
  mockFlowLayout,
  mountFixture,
} from './helpers.js';

beforeAll(() => ensureWasmInit());
afterEach(() => {
  cleanupMounted();
  vi.restoreAllMocks();
});

describe('hooks, state & lifecycle', () => {
  it('supports useSvelteFlow viewport and coordinate conversion helpers', async () => {
    let handle!: FlowHarnessHandle;
    const { target } = mountFixture(FlowHarness, {
      flowProps: {
        width: 800,
        height: 600,
        snapGrid: [20, 20],
        nodes: [
          { id: '1', position: { x: 0, y: 0 }, data: { label: 'A' }, measured: { width: 100, height: 50 } },
          { id: '2', position: { x: 300, y: 200 }, data: { label: 'B' }, measured: { width: 100, height: 50 } },
        ],
        edges: [],
      },
      onReady: (h) => {
        handle = h;
      },
    });

    mockFlowLayout(target, { flowRect: { x: 50, y: 30, width: 800, height: 600 } });

    expect(await handle.flow.fitView({ padding: 0.1 })).toBe(true);
    expect(handle.flow.getZoom()).toBeGreaterThanOrEqual(0.5);

    expect(await handle.flow.fitBounds({ x: 0, y: 0, width: 400, height: 300 })).toBe(true);
    expect(Number.isFinite(handle.flow.getViewport().x)).toBe(true);

    expect(await handle.flow.setCenter(100, 100, { zoom: 1 })).toBe(true);
    expect(handle.flow.getViewport()).toEqual({ x: 300, y: 200, zoom: 1 });

    // Round-trip screen <-> flow coordinates accounting for wrapper offset (50, 30)
    const screenPt = handle.flow.flowToScreenPosition({ x: 100, y: 100 });
    expect(screenPt).toEqual({ x: 450, y: 330 });
    expect(handle.flow.screenToFlowPosition(screenPt, { snapToGrid: false })).toEqual({ x: 100, y: 100 });
    const snapped = handle.flow.screenToFlowPosition({ x: 463, y: 342 }, { snapToGrid: true });
    expect(snapped.x % 20).toBe(0);
    expect(snapped.y % 20).toBe(0);
  });

  it('computes getIntersectingNodes and isNodeIntersecting for partial and full overlap', () => {
    let handle!: FlowHarnessHandle;
    mountFixture(FlowHarness, {
      flowProps: {
        width: 800,
        height: 600,
        nodes: [
          { id: '1', position: { x: 0, y: 0 }, data: { label: 'Base' }, measured: { width: 100, height: 100 } },
          { id: '2', position: { x: 50, y: 50 }, data: { label: 'Partial' }, measured: { width: 100, height: 100 } },
          { id: '3', position: { x: 10, y: 10 }, data: { label: 'Full' }, measured: { width: 50, height: 50 } },
          { id: '4', position: { x: 300, y: 300 }, data: { label: 'Far' }, measured: { width: 50, height: 50 } },
        ],
        edges: [],
      },
      onReady: (h) => {
        handle = h;
      },
    });

    expect(handle.flow.getIntersectingNodes({ id: '1' }, true).map((n) => n.id).sort()).toEqual(['2', '3']);
    expect(handle.flow.getIntersectingNodes({ id: '1' }, false).map((n) => n.id)).toEqual(['3']);
    expect(handle.flow.isNodeIntersecting({ id: '1' }, { x: 50, y: 50, width: 100, height: 100 }, true)).toBe(true);
    expect(handle.flow.isNodeIntersecting({ id: '1' }, { x: 50, y: 50, width: 100, height: 100 }, false)).toBe(false);
    expect(handle.flow.isNodeIntersecting({ id: '4' }, { x: 0, y: 0, width: 100, height: 100 }, true)).toBe(false);
  });

  it('mutates nodes/edges via updateNode, updateNodeData, updateEdge, updateEdgeData, deleteElements, and toObject', async () => {
    let handle!: FlowHarnessHandle;
    mountFixture(FlowHarness, {
      flowProps: {
        width: 800,
        height: 600,
        nodes: [
          { id: '1', position: { x: 0, y: 0 }, data: { label: 'A', count: 1 }, measured: { width: 100, height: 40 } },
          { id: '2', position: { x: 200, y: 0 }, data: { label: 'B' }, measured: { width: 100, height: 40 } },
        ],
        edges: [{ id: 'e1-2', source: '1', target: '2', data: { weight: 1, tag: 'x' } }],
      },
      onReady: (h) => {
        handle = h;
      },
    });

    handle.flow.updateNode('1', (n) => ({ position: { x: n.position.x + 25, y: 10 } }));
    expect(handle.flow.getNode('1')?.position).toEqual({ x: 25, y: 10 });

    handle.flow.updateNodeData('1', { count: 2 });
    expect(handle.flow.getNode('1')?.data).toEqual({ label: 'A', count: 2 });

    handle.flow.updateNodeData('1', { only: true }, { replace: true });
    expect(handle.flow.getNode('1')?.data).toEqual({ only: true });

    handle.flow.updateEdge('e1-2', { animated: true });
    expect(handle.flow.getEdge('e1-2')?.animated).toBe(true);

    handle.flow.updateEdgeData('e1-2', { weight: 5 });
    expect(handle.flow.getEdge('e1-2')?.data).toEqual({ weight: 5, tag: 'x' });

    handle.flow.updateEdgeData('e1-2', { fresh: 9 }, { replace: true });
    expect(handle.flow.getEdge('e1-2')?.data).toEqual({ fresh: 9 });

    const snap = handle.flow.toObject();
    expect(snap.nodes).toHaveLength(2);
    expect(snap.edges).toHaveLength(1);
    snap.nodes[0].position.x = 9999;
    expect(handle.flow.getNode('1')?.position.x).toBe(25);

    const deleted = await handle.flow.deleteElements({ nodes: [{ id: '2' }] });
    expect(deleted.deletedNodes.map((n) => n.id)).toEqual(['2']);
    expect(deleted.deletedEdges.map((e) => e.id)).toEqual(['e1-2']);
    expect(handle.nodes.current.map((n) => n.id)).toEqual(['1']);
    expect(handle.edges.current).toHaveLength(0);
  });

  it('keeps reactive hooks (useNodes, useEdges, useViewport, useNodesData, useEdgesData, useInternalNode, useInitialized) synced', () => {
    let handle!: FlowHarnessHandle;
    mountFixture(FlowHarness, {
      flowProps: {
        width: 800,
        height: 600,
        nodes: [
          { id: '1', position: { x: 0, y: 0 }, data: { label: 'N1' }, measured: { width: 100, height: 40 } },
          { id: '2', position: { x: 200, y: 0 }, data: { label: 'N2' }, measured: { width: 100, height: 40 } },
        ],
        edges: [
          { id: 'e1-2', source: '1', target: '2', data: { v: 10 } },
          { id: 'e2-3', source: '2', target: '1', data: { v: 20 } },
        ],
      },
      onReady: (h) => {
        handle = h;
      },
    });

    expect(handle.nodes.current).toHaveLength(2);
    expect(handle.node1.current?.data.label).toBe('N1');
    expect(handle.edges.current).toHaveLength(2);
    expect(handle.edge1.current?.data?.v).toBe(10);
    expect(handle.nodeData1.current?.data.label).toBe('N1');
    expect((handle.nodesDataPair.current as Array<{ id: string }>).map((d) => d.id)).toEqual(['1', '2']);
    expect(handle.edgeData1.current?.data?.v).toBe(10);
    expect((handle.edgesDataPair.current as Array<{ id: string }>).map((d) => d.id)).toEqual(['e1-2', 'e2-3']);
    expect(handle.internalNode1.current?.internals.positionAbsolute).toEqual({ x: 0, y: 0 });
    expect(handle.nodesInitialized.current).toBe(true);
    expect(handle.viewportInitialized.current).toBe(true);
    expect(handle.initialized.current).toBe(true);

    handle.viewport.set({ x: 40, y: 50, zoom: 1.25 });
    flushSync();
    expect(handle.viewport.current).toEqual({ x: 40, y: 50, zoom: 1.25 });

    handle.viewport.update((vp) => ({ ...vp, x: vp.x + 10 }));
    flushSync();
    expect(handle.viewport.current.x).toBe(50);

    handle.flow.updateNodeData('1', { label: 'Updated' });
    flushSync();
    expect(handle.nodeData1.current?.data.label).toBe('Updated');
  });

  it('tracks live edge additions/removals in useNodeConnections with onConnect/onDisconnect callbacks', () => {
    const onConn = vi.fn();
    const onDisc = vi.fn();
    let handle!: FlowHarnessHandle;

    mountFixture(FlowHarness, {
      flowProps: {
        width: 800,
        height: 600,
        nodes: [
          { id: '1', position: { x: 0, y: 0 }, data: { label: 'A' }, measured: { width: 100, height: 40 } },
          { id: '2', position: { x: 200, y: 0 }, data: { label: 'B' }, measured: { width: 100, height: 40 } },
          { id: '3', position: { x: 400, y: 0 }, data: { label: 'C' }, measured: { width: 100, height: 40 } },
        ],
        edges: [{ id: 'e1-2', source: '1', target: '2' }],
      },
      onConnHookConnect: onConn,
      onConnHookDisconnect: onDisc,
      onReady: (h) => {
        handle = h;
      },
    });

    expect(handle.nodeConns1.current).toHaveLength(1);
    onConn.mockClear();
    onDisc.mockClear();

    handle.flow.addEdges({ id: 'e1-3', source: '1', target: '3' });
    flushSync();
    expect(handle.nodeConns1.current).toHaveLength(2);
    expect(onConn).toHaveBeenCalledTimes(1);
    expect(onConn.mock.calls[0][0].map((c: { edgeId: string }) => c.edgeId)).toEqual(['e1-3']);

    handle.store.setEdges([{ id: 'e1-2', source: '1', target: '2' }]);
    flushSync();
    expect(handle.nodeConns1.current).toHaveLength(1);
    expect(onDisc).toHaveBeenCalledTimes(1);
    expect(onDisc.mock.calls[0][0].map((c: { edgeId: string }) => c.edgeId)).toEqual(['e1-3']);
  });

  it('supports useUpdateNodeInternals inside a node and throws without id outside a node', async () => {
    let callInside!: () => void;
    let handle!: FlowHarnessHandle;

    const { target } = mountFixture(FlowHarness, {
      flowProps: {
        width: 800,
        height: 600,
        nodeTypes: { conn: ConnectionNode },
        nodes: [
          {
            id: '1',
            type: 'conn',
            position: { x: 0, y: 0 },
            data: {
              label: 'Dyn',
              registerUpdateInternals: (fn: () => void) => {
                callInside = fn;
              },
            },
          },
        ],
        edges: [],
      },
      onReady: (h) => {
        handle = h;
      },
    });

    expect(() => handle.updateInternals()).toThrow(/outside of a node/i);

    mockFlowLayout(target, { nodes: { '1': { x: 0, y: 0, width: 180, height: 70 } } });
    callInside();
    await flushRaf();
    expect(handle.flow.getInternalNode('1')?.measured).toEqual({ width: 180, height: 70 });

    mockFlowLayout(target, { nodes: { '1': { x: 0, y: 0, width: 220, height: 90 } } });
    handle.updateInternals('1');
    await flushRaf();
    expect(handle.flow.getInternalNode('1')?.measured).toEqual({ width: 220, height: 90 });
  });

  it('resolves colorMode light/dark/system (reacting to matchMedia) and forceColorMode override', () => {
    let matches = true;
    const listeners = new Set<() => void>();
    Object.defineProperty(window, 'matchMedia', {
      configurable: true,
      writable: true,
      value: vi.fn().mockImplementation(() => ({
        get matches() {
          return matches;
        },
        media: '(prefers-color-scheme: dark)',
        addEventListener: (_: string, cb: () => void) => listeners.add(cb),
        removeEventListener: (_: string, cb: () => void) => listeners.delete(cb),
      })),
    });

    const { target } = mountFixture(FlowHarness, {
      flowProps: { width: 800, height: 600, colorMode: 'system', nodes: [], edges: [] },
    });
    const wrapper = target.querySelector('[data-testid="wf__wrapper"]')!;
    expect(wrapper.classList.contains('dark')).toBe(true);

    matches = false;
    listeners.forEach((fn) => fn());
    flushSync();
    expect(wrapper.classList.contains('light')).toBe(true);
    cleanupMounted();

    // forceColorMode overrides colorMode
    const { target: t2 } = mountFixture(FlowHarness, {
      flowProps: { width: 800, height: 600, colorMode: 'dark', forceColorMode: 'light', nodes: [], edges: [] },
    });
    const w2 = t2.querySelector('[data-testid="wf__wrapper"]')!;
    expect(w2.classList.contains('light')).toBe(true);
    expect(w2.classList.contains('dark')).toBe(false);
  });

  it('hosts SvelteFlow and portals cleanly inside an open ShadowRoot', () => {
    const host = document.createElement('div');
    document.body.appendChild(host);
    const shadow = host.attachShadow({ mode: 'open' });

    const { target } = mountFixture(
      FlowHarness,
      {
        flowProps: {
          width: 600,
          height: 400,
          nodeTypes: { res: ResizableNode },
          nodes: [
            {
              id: '1',
              type: 'res',
              selected: true,
              position: { x: 20, y: 20 },
              data: { label: 'ShadowNode', toolbarVisible: true },
              measured: { width: 100, height: 40 },
            },
          ],
          edges: [],
        },
        withPortals: true,
      },
      shadow,
    );

    const wrapper = target.querySelector('[data-testid="wf__wrapper"]')!;
    expect(wrapper).not.toBeNull();
    expect(wrapper.getRootNode()).toBe(shadow);
    expect(shadow.querySelector('[data-testid="ntoolbar-1"]')?.closest('.wasm-flow__node-toolbar')?.parentElement).toBe(wrapper);
    expect(shadow.querySelector('.wasm-flow__viewport-front [data-testid="harness-front"]')?.textContent).toBe('F');
    // Nothing leaked into light DOM body
    expect(document.body.querySelector('.wasm-flow')).toBeNull();
  });

  it('shares store with sibling hooks via SvelteFlowProvider and cleans up on unmount', () => {
    let siblingStore!: SvelteFlowStore;
    let handle!: FlowHarnessHandle;

    const host1 = document.createElement('div');
    document.body.appendChild(host1);
    const app = mount(FlowHarness, {
      target: host1,
      props: {
        withProvider: true,
        providerReady: (s) => {
          siblingStore = s;
        },
        flowProps: {
          width: 800,
          height: 600,
          nodes: [{ id: '1', position: { x: 0, y: 0 }, data: { label: 'Prov' }, measured: { width: 100, height: 40 } }],
          edges: [],
        },
        onReady: (h) => {
          handle = h;
        },
      },
    });
    flushSync();

    expect(siblingStore).toBe(handle.store);
    expect(siblingStore.nodes).toHaveLength(1);

    const removeSpy = vi.spyOn(window, 'removeEventListener');
    unmount(app);
    flushSync();
    expect(removeSpy).toHaveBeenCalledWith('keydown', expect.any(Function), expect.anything());
    expect(removeSpy).toHaveBeenCalledWith('keyup', expect.any(Function), expect.anything());
    // Destroy idempotent
    expect(() => handle.store.destroy()).not.toThrow();

    // Fresh remount works cleanly
    const t2 = document.createElement('div');
    document.body.appendChild(t2);
    const fresh = mountFixture(
      SvelteFlow,
      {
        width: 400,
        height: 300,
        nodes: [{ id: 'r1', position: { x: 0, y: 0 }, data: { label: 'Remounted' } }],
        edges: [] as Edge[],
      },
      t2,
    );
    expect(fresh.target.querySelector('.wasm-flow__node')?.textContent?.trim()).toBe('Remounted');
  });
});
