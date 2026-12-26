// @vitest-environment jsdom
import { createApp, defineComponent, h, nextTick, ref } from 'vue';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import {
  ErrorCode,
  isErrorOfType,
  NodeToolbar,
  Position,
  setupVueFlow,
  storeToRefs,
  useConnection,
  useEdge,
  useEdgesData,
  useHandle,
  useInternalNode,
  useNode,
  useNodeConnections,
  useNodesData,
  useNodesInitialized,
  useVueFlow,
  useVueFlowStore,
  VueFlow,
  type Edge,
  type Node,
} from '../index';
import { dispatchPointer, ensureWasm, makeRect, mountComponent, mountFlow } from './helpers';

beforeAll(() => {
  ensureWasm();
});

describe('@wasmflow-rs/vue composables, state, ShadowDom & colorMode', () => {
  it('emits NODE_NOT_FOUND and EDGE_NOT_FOUND errors from useNode / useEdge / useInternalNode', async () => {
    const errors: unknown[] = [];
    let missingNode: any;
    let missingEdge: any;
    let missingInternal: any;

    const Comp = defineComponent({
      setup() {
        const inst = setupVueFlow({ nodes: [], edges: [] });
        inst.onError((err) => errors.push(err));
        missingNode = useNode('nope');
        missingEdge = useEdge('nope-edge');
        missingInternal = useInternalNode('nope');
        return () => null;
      },
    });

    const m = await mountComponent(Comp);
    expect(missingNode.node.value).toBeUndefined();
    expect(missingEdge.edge.value).toBeUndefined();
    expect(missingInternal.value).toBeUndefined();
    expect(errors.some((e) => isErrorOfType(e as any, ErrorCode.NODE_NOT_FOUND))).toBe(true);
    expect(errors.some((e) => isErrorOfType(e as any, ErrorCode.EDGE_NOT_FOUND))).toBe(true);
    m.unmount();
  });

  it('tracks reactive storeToRefs, useNodesData, useEdgesData, useNodeConnections, useNodesInitialized, and useConnection', async () => {
    let api: any;
    const Comp = defineComponent({
      setup() {
        const inst = setupVueFlow({
          nodes: [
            { id: '1', position: { x: 0, y: 0 }, data: { val: 1 }, measured: { width: 100, height: 40 } },
            { id: '2', position: { x: 200, y: 0 }, data: { val: 2 } },
          ],
          edges: [{ id: 'e1', source: '1', target: '2', data: { weight: 3 } }],
        });
        const store = useVueFlowStore();
        const refs = storeToRefs(store);
        const nd = useNodesData('1');
        const nds = useNodesData(['1', 'missing', '2']);
        const ed = useEdgesData('e1');
        const eds = useEdgesData(['e1', 'missing']);
        const conns = useNodeConnections({ id: '1', handleType: 'source' });
        const init = useNodesInitialized();
        const conn = useConnection();
        api = { inst, refs, nd, nds, ed, eds, conns, init, conn };
        return () => null;
      },
    });

    const m = await mountComponent(Comp);
    expect(api.init.value).toBe(false);
    expect(api.nds.value).toHaveLength(2);
    expect(api.eds.value).toHaveLength(1);
    expect(api.conns.value).toHaveLength(1);

    api.inst.updateEdgeData('e1', { weight: 10 });
    await nextTick();
    expect(api.ed.value?.data?.weight).toBe(10);

    api.inst.updateEdgeData('e1', { only: true }, { replace: true });
    await nextTick();
    expect(api.ed.value?.data).toEqual({ only: true });

    api.inst.updateNodeMeasurements([
      { id: '1', width: 100, height: 40, handleBounds: { source: null, target: null } },
      { id: '2', width: 100, height: 40, handleBounds: { source: null, target: null } },
    ]);
    await nextTick();
    expect(api.init.value).toBe(true);
    expect(api.refs.nodesInitialized.value).toBe(true);

    api.inst.cancelConnection();
    await nextTick();
    expect(api.conn.value.inProgress).toBe(false);
    m.unmount();
  });

  it('supports direct useHandle click-connect with per-handle isValidConnection override', async () => {
    const onConnect = vi.fn();
    let api: any;

    const Comp = defineComponent({
      setup() {
        const inst = setupVueFlow({
          nodes: [
            { id: 'a', position: { x: 0, y: 0 }, data: {}, measured: { width: 100, height: 40 } },
            { id: 'b', position: { x: 200, y: 0 }, data: {}, measured: { width: 100, height: 40 } },
          ],
        });
        inst.onConnect(onConnect);
        const h1 = useHandle({
          nodeId: 'a',
          handleId: 'out',
          type: 'source',
        });
        const h2Blocked = useHandle({
          nodeId: 'b',
          handleId: 'in',
          type: 'target',
          isValidConnection: () => false,
        });
        const h2Allowed = useHandle({
          nodeId: 'b',
          handleId: 'in2',
          type: 'target',
          isValidConnection: () => true,
        });
        api = { inst, h1, h2Blocked, h2Allowed };
        return () => null;
      },
    });

    const m = await mountComponent(Comp);
    const fakeEvt = new MouseEvent('click', { clientX: 10, clientY: 10 });
    api.h1.handleClick(fakeEvt);
    api.h2Blocked.handleClick(fakeEvt);
    expect(onConnect).not.toHaveBeenCalled();

    api.h1.handleClick(fakeEvt);
    api.h2Allowed.handleClick(fakeEvt);
    expect(onConnect).toHaveBeenCalledTimes(1);
    expect(onConnect.mock.calls[0][0]).toEqual({
      source: 'a',
      sourceHandle: 'out',
      target: 'b',
      targetHandle: 'in2',
    });
    m.unmount();
  });

  it('round-trips toObject/fromObject including legacy position/zoom and computes fitBounds/intersections', async () => {
    const nodes: Node[] = [
      { id: '1', position: { x: 0, y: 0 }, data: { label: 'A' }, measured: { width: 100, height: 100 } },
      { id: '2', position: { x: 50, y: 0 }, data: { label: 'B' }, measured: { width: 100, height: 100 } },
      { id: '3', position: { x: 400, y: 400 }, data: { label: 'C' }, measured: { width: 100, height: 100 } },
    ];
    const edges: Edge[] = [{ id: 'e1-2', source: '1', target: '2' }];

    const flow = await mountFlow({ nodes, edges, minZoom: 0.1, maxZoom: 4 });
    await flow.instance.fitBounds({ x: 0, y: 0, width: 200, height: 200 }, { padding: 0.1 });
    expect(flow.instance.getViewport().zoom).toBeGreaterThan(0);

    await flow.instance.setCenter(100, 100, { zoom: 1.5 });
    expect(flow.instance.getViewport().zoom).toBeCloseTo(1.5);

    // Partial vs full intersection
    expect(flow.instance.getIntersectingNodes({ x: 0, y: 0, width: 75, height: 100 }, true).map((n) => n.id)).toEqual(['1', '2']);
    expect(flow.instance.getIntersectingNodes({ x: 0, y: 0, width: 100, height: 100 }, false).map((n) => n.id)).toEqual(['1']);
    expect(flow.instance.isNodeIntersecting(nodes[0], { x: 50, y: 0, width: 100, height: 100 }, true)).toBe(true);
    expect(flow.instance.getIntersectingNodes(nodes[0], true).map((n) => n.id)).toEqual(['2']);

    const snap = flow.instance.toObject();
    flow.instance.setNodes([]);
    flow.instance.setEdges([]);
    await flow.instance.fromObject({ nodes: snap.nodes, edges: snap.edges, position: [40, 20], zoom: 1.25 });
    expect(flow.instance.nodes.value).toHaveLength(3);
    expect(flow.instance.edges.value).toHaveLength(1);
    expect(flow.instance.getViewport()).toEqual({ x: 40, y: 20, zoom: 1.25 });
    flow.unmount();
  });

  it('mounts cleanly inside a ShadowRoot with working drag and NodeToolbar teleport', async () => {
    const host = document.createElement('div');
    document.body.appendChild(host);
    const shadow = host.attachShadow({ mode: 'open' });
    const mountPoint = document.createElement('div');
    shadow.appendChild(mountPoint);

    const spy = vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
      if (this.classList.contains('wasm-flow') || this.classList.contains('wasm-flow__pane')) {
        return makeRect(0, 0, 800, 600);
      }
      return makeRect(0, 0, 0, 0);
    });

    let inst: any;
    const app = createApp({
      render: () =>
        h(
          VueFlow,
          {
            nodes: [{ id: 's1', position: { x: 20, y: 20 }, selected: true, data: {}, measured: { width: 100, height: 40 } }],
            nodeDragThreshold: 0,
            onInit: (i: any) => {
              inst = i;
            },
          },
          () => [h(NodeToolbar, { nodeId: 's1', isVisible: true }, () => h('span', { class: 'shadow-tb' }, 'STB'))],
        ),
    });
    app.mount(mountPoint);
    await nextTick();
    await nextTick();

    expect(shadow.querySelector('.wasm-flow')).not.toBeNull();
    expect(shadow.querySelector('.shadow-tb')).not.toBeNull();
    expect(document.body.querySelector('.shadow-tb')).toBeNull();

    const nodeEl = shadow.querySelector('.wasm-flow__node[data-id="s1"]') as HTMLElement;
    dispatchPointer(nodeEl, 'pointerdown', { clientX: 30, clientY: 30 });
    dispatchPointer(shadow, 'pointermove', { clientX: 80, clientY: 70 });
    dispatchPointer(shadow, 'pointerup', { clientX: 80, clientY: 70, buttons: 0 });
    await nextTick();
    expect(inst.getNode('s1')?.position).toEqual({ x: 70, y: 60 });

    app.unmount();
    spy.mockRestore();
    host.remove();
  });

  it('applies colorMode light, dark, and system (via matchMedia)', async () => {
    const colorMode = ref<'light' | 'dark' | 'system'>('light');
    const origMatchMedia = window.matchMedia;
    window.matchMedia = vi.fn().mockReturnValue({
      matches: true,
      media: '(prefers-color-scheme: dark)',
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    }) as any;

    try {
      const Wrapper = defineComponent({
        setup() {
          return () => h(VueFlow, { colorMode: colorMode.value, nodes: [] });
        },
      });
      const m = await mountComponent(Wrapper);
      const root = m.container.querySelector('.wasm-flow')!;
      expect(root.classList.contains('light')).toBe(true);

      colorMode.value = 'dark';
      await nextTick();
      expect(root.classList.contains('dark')).toBe(true);

      colorMode.value = 'system';
      await nextTick();
      expect(root.classList.contains('dark')).toBe(true);
      m.unmount();
    } finally {
      window.matchMedia = origMatchMedia;
    }
  });
});
