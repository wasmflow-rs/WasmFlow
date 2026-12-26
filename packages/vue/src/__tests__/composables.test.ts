// @vitest-environment jsdom
import { defineComponent, h, nextTick, provide, ref } from 'vue';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import {
  ErrorCode,
  isErrorOfType,
  Position,
  setupVueFlow,
  storeToRefs,
  useConnection,
  useEdge,
  useEdgesData,
  useInternalNode,
  useKeyPress,
  useNode,
  useNodeConnections,
  useNodeId,
  useNodesData,
  useNodesInitialized,
  useVueFlow,
  useVueFlowStore,
  VueFlowError,
  type Edge,
  type Node,
} from '../index';
import { EdgeId, NodeId } from '../context';
import { ensureWasm, mountComponent } from './helpers';

beforeAll(() => {
  ensureWasm();
});

describe('@wasmflow-rs/vue composables', () => {
  it('throws VueFlowError when useVueFlow / useVueFlowStore are called outside provider', async () => {
    let caughtA: unknown;
    let caughtB: unknown;
    const Comp = defineComponent({
      setup() {
        try {
          useVueFlow();
        } catch (err) {
          caughtA = err;
        }
        try {
          useVueFlowStore();
        } catch (err) {
          caughtB = err;
        }
        return () => null;
      },
    });
    const m = await mountComponent(Comp);
    expect(caughtA).toBeInstanceOf(VueFlowError);
    expect(isErrorOfType(caughtA as VueFlowError, ErrorCode.USE_VUE_FLOW_OUTSIDE_PROVIDER)).toBe(true);
    expect(caughtB).toBeInstanceOf(VueFlowError);
    m.unmount();
  });

  it('supports setupVueFlow, storeToRefs, useNode, useInternalNode, useEdge, useNodeId', async () => {
    const nodes: Node[] = [
      { id: 'n1', type: 'input', position: { x: 0, y: 0 }, data: { label: 'One' }, measured: { width: 100, height: 40 } },
      { id: 'n2', type: 'output', position: { x: 200, y: 0 }, data: { label: 'Two' }, parentId: 'n1', measured: { width: 100, height: 40 } },
    ];
    const edges: Edge[] = [{ id: 'e1', source: 'n1', target: 'n2', data: { kind: 'wire' } }];

    let captured: any = {};
    const Grandchild = defineComponent({
      setup() {
        const nodeId = useNodeId();
        const nodeRes = useNode();
        const internal = useInternalNode();
        const edgeRes = useEdge();
        const store = useVueFlowStore();
        const { viewport } = storeToRefs(store);
        captured = { ...captured, nodeId, nodeRes, internal, edgeRes, viewport };
        return () => null;
      },
    });

    const Child = defineComponent({
      setup() {
        provide(NodeId, 'n2');
        provide(EdgeId, 'e1');
        return () => h(Grandchild);
      },
    });

    const Parent = defineComponent({
      setup() {
        const inst = setupVueFlow({ nodes, edges });
        captured.inst = inst;
        return () => h(Child);
      },
    });

    const m = await mountComponent(Parent);
    expect(captured.nodeId).toBe('n2');
    expect(captured.nodeRes.id).toBe('n2');
    expect(captured.nodeRes.node.value?.data.label).toBe('Two');
    expect(captured.nodeRes.parentNode.value?.id).toBe('n1');
    expect(captured.nodeRes.connectedEdges.value).toHaveLength(1);
    expect(captured.internal.value?.internals.positionAbsolute).toEqual({ x: 200, y: 0 });
    expect(captured.edgeRes.id).toBe('e1');
    expect(captured.edgeRes.edge.value?.data?.kind).toBe('wire');
    expect(captured.viewport.value).toEqual({ x: 0, y: 0, zoom: 1 });
    m.unmount();
  });

  it('tracks useNodesData, useEdgesData, useNodeConnections, useNodesInitialized, and useConnection', async () => {
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const onConnect = vi.fn();
    const onDisconnect = vi.fn();
    let api: any = {};

    const Comp = defineComponent({
      setup() {
        const inst = setupVueFlow({
          nodes: [
            { id: '1', position: { x: 0, y: 0 }, data: { count: 1 } },
            { id: '2', position: { x: 100, y: 0 }, data: { count: 2 }, hidden: true },
          ],
          edges: [{ id: 'e1', source: '1', target: '2', data: { label: 'init' } }],
        });
        const nodeData = useNodesData('1');
        const nodesDataArr = useNodesData(['1', '2']);
        const edgeData = useEdgesData('e1');
        const conns = useNodeConnections({ id: '1', handleType: 'source', onConnect, onDisconnect });
        const initVisible = useNodesInitialized({ includeHiddenNodes: false });
        const initAll = useNodesInitialized({ includeHiddenNodes: true });
        const connection = useConnection();
        api = { inst, nodeData, nodesDataArr, edgeData, conns, initVisible, initAll, connection };
        return () => null;
      },
    });

    const m = await mountComponent(Comp);
    expect(api.nodeData.value).toEqual({ id: '1', type: undefined, data: { count: 1 } });
    expect(api.nodesDataArr.value).toHaveLength(2);
    expect(api.edgeData.value).toEqual({ id: 'e1', type: undefined, data: { label: 'init' } });
    expect(api.conns.value).toHaveLength(1);
    expect(api.initVisible.value).toBe(false);
    expect(api.initAll.value).toBe(false);
    expect(api.connection.value.inProgress).toBe(false);

    // Measure only visible node '1'
    api.inst.updateNodeMeasurements([
      { id: '1', width: 100, height: 40, handleBounds: { source: null, target: null } },
    ]);
    await nextTick();
    expect(api.initVisible.value).toBe(true);
    expect(api.initAll.value).toBe(false);

    // Unrelated position change preserves shallow nodeData ref
    const prevRef = api.nodeData.value;
    api.inst.updateNode('1', { position: { x: 50, y: 50 } });
    await nextTick();
    expect(api.nodeData.value).toBe(prevRef);

    // Data update triggers new value
    api.inst.updateNodeData('1', { count: 9 });
    await nextTick();
    expect(api.nodeData.value.data.count).toBe(9);

    // Disconnecting triggers callback
    api.inst.setEdges([]);
    await nextTick();
    expect(api.conns.value).toHaveLength(0);
    expect(onDisconnect).toHaveBeenCalledTimes(1);

    // Reconnecting triggers callback
    api.inst.setEdges([{ id: 'e2', source: '1', target: '2' }]);
    await nextTick();
    expect(onConnect).toHaveBeenCalledTimes(1);

    // Active connection transforms `to` to flow coords
    api.inst.syncViewport({ x: 100, y: 50, zoom: 2 });
    const internal1 = api.inst.getInternalNode('1');
    api.inst.updateConnection({
      inProgress: true,
      isValid: true,
      from: { x: 0, y: 0 },
      fromHandle: { id: null, nodeId: '1', type: 'source', position: Position.Bottom, x: 0, y: 0, width: 6, height: 6 },
      fromPosition: Position.Bottom,
      fromNode: internal1,
      to: { x: 300, y: 150 },
      toHandle: null,
      toPosition: Position.Top,
      toNode: null,
      pointer: { x: 300, y: 150 },
    });
    await nextTick();
    expect(api.connection.value.inProgress).toBe(true);
    expect(api.connection.value.to).toEqual({ x: 100, y: 50 });

    // Setting computed warns
    api.nodeData.value = null;
    api.edgeData.value = null;
    expect(warnSpy).toHaveBeenCalledTimes(2);
    warnSpy.mockRestore();
    m.unmount();
  });

  it('tracks single keys, combinations, boolean/null filters, and blur reset in useKeyPress', async () => {
    const filter = ref<any>('Shift');
    let pressed: any;
    let comboPressed: any;
    const Comp = defineComponent({
      setup() {
        pressed = useKeyPress(filter);
        comboPressed = useKeyPress('Meta+a');
        return () => null;
      },
    });
    const m = await mountComponent(Comp);

    expect(pressed.value).toBe(false);
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Shift', code: 'ShiftLeft', shiftKey: true }));
    await nextTick();
    expect(pressed.value).toBe(true);

    document.dispatchEvent(new KeyboardEvent('keyup', { key: 'Shift', code: 'ShiftLeft' }));
    await nextTick();
    expect(pressed.value).toBe(false);

    // Combination
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Meta', code: 'MetaLeft', metaKey: true }));
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'a', code: 'KeyA', metaKey: true }));
    await nextTick();
    expect(comboPressed.value).toBe(true);

    window.dispatchEvent(new Event('blur'));
    await nextTick();
    expect(comboPressed.value).toBe(false);

    // Boolean & null filters
    filter.value = true;
    await nextTick();
    expect(pressed.value).toBe(true);

    filter.value = null;
    await nextTick();
    expect(pressed.value).toBe(false);

    m.unmount();
  });
});
