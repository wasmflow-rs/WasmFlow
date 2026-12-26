// @vitest-environment jsdom
import { defineComponent, h, nextTick } from 'vue';
import { beforeAll, describe, expect, expectTypeOf, it } from 'vitest';
import {
  addEdge,
  Background,
  EdgeChangeset,
  isEdge,
  isInternalNode,
  isNode,
  MiniMap,
  NodeChangeset,
  NodeToolbar,
  Position,
  reconnectEdge,
  setupVueFlow,
  storeToRefs,
  useConnection,
  useEdge,
  useEdgesData,
  useInternalNode,
  useNode,
  useNodesData,
  useVueFlow,
  useVueFlowStore,
  type Edge,
  type EdgeProps,
  type InternalNode,
  type Node,
  type NodeProps,
  type VueFlowInstance,
  type VueFlowProps,
} from '../index';
import { ensureWasm, makeRect, mountComponent, mountFlow } from './helpers';

beforeAll(() => {
  ensureWasm();
});

// Custom strongly typed node & edge domain models for compile-time + runtime checks
type CustomNodeData = { label: string; count: number };
type CustomNode = Node<CustomNodeData, 'custom'>;

type CustomEdgeData = { weight: number; channel: 'alpha' | 'beta' };
type CustomEdge = Edge<CustomEdgeData, 'weighted'>;

describe('@wasmflow-rs/vue TypeScript generics & upstream generic-tests parity', () => {
  it('preserves strict TypeScript generics across composables, utilities, and changesets', async () => {
    const sampleNodes: CustomNode[] = [
      { id: 'n1', type: 'custom', position: { x: 0, y: 0 }, data: { label: 'One', count: 1 } },
      { id: 'n2', type: 'custom', position: { x: 100, y: 0 }, data: { label: 'Two', count: 2 } },
    ];
    const sampleEdges: CustomEdge[] = [
      { id: 'e1', type: 'weighted', source: 'n1', target: 'n2', data: { weight: 3, channel: 'alpha' } },
    ];

    const flowProps: VueFlowProps<CustomNode, CustomEdge> = {
      nodes: sampleNodes,
      edges: sampleEdges,
      defaultEdgeOptions: { animated: true },
    };
    expectTypeOf(flowProps.nodes).toEqualTypeOf<CustomNode[] | undefined>();
    expectTypeOf(flowProps.edges).toEqualTypeOf<CustomEdge[] | undefined>();

    const ncs = new NodeChangeset<any>([{ id: 'n1', type: 'select', selected: true }]);
    const ecs = new EdgeChangeset<any>([{ id: 'e1', type: 'select', selected: true }]);
    expectTypeOf(ncs.toArray()).toMatchTypeOf<Array<{ id: string }>>();
    expectTypeOf(ecs.toArray()).toMatchTypeOf<Array<{ id: string }>>();

    const added = addEdge<CustomEdge>(
      { id: 'e2', type: 'weighted', source: 'n2', target: 'n1', data: { weight: 5, channel: 'beta' } },
      sampleEdges,
    );
    expectTypeOf(added).toEqualTypeOf<CustomEdge[]>();
    const reconnected = reconnectEdge<CustomEdge>(
      sampleEdges[0],
      { source: 'n1', target: 'n2', sourceHandle: null, targetHandle: null },
      sampleEdges,
    );
    expectTypeOf(reconnected).toEqualTypeOf<CustomEdge[]>();

    const maybeNode: unknown = sampleNodes[0];
    if (isNode<CustomNode>(maybeNode)) {
      expectTypeOf(maybeNode.data.count).toEqualTypeOf<number>();
    }
    const maybeEdge: unknown = sampleEdges[0];
    if (isEdge<CustomEdge>(maybeEdge)) {
      expectTypeOf(maybeEdge.data?.channel).toEqualTypeOf<'alpha' | 'beta' | undefined>();
    }

    type CNProps = NodeProps<CustomNode>;
    type CEProps = EdgeProps<CustomEdge>;
    expectTypeOf<CNProps['data']>().toEqualTypeOf<CustomNodeData>();
    expectTypeOf<CEProps['data']>().toEqualTypeOf<CustomEdgeData | undefined>();

    let captured!: {
      inst: VueFlowInstance<CustomNode, CustomEdge>;
      nodeCount: number | undefined;
      edgeWeight: number | undefined;
      internalPosX: number | undefined;
    };

    const Child = defineComponent({
      setup() {
        const inst = useVueFlow<CustomNode, CustomEdge>();
        const store = useVueFlowStore<CustomNode, CustomEdge>();
        const { nodes } = storeToRefs(store);
        const { node } = useNode<CustomNode>('n1');
        const { edge } = useEdge<CustomEdge>('e1');
        const internal = useInternalNode<CustomNode>('n1');
        const nd = useNodesData<CustomNode>('n1');
        const ed = useEdgesData<CustomEdge>('e1');
        const conn = useConnection<CustomNode>();

        expectTypeOf(inst.nodes.value).toEqualTypeOf<CustomNode[]>();
        expectTypeOf(nodes.value).toEqualTypeOf<CustomNode[]>();
        expectTypeOf(node.value).toEqualTypeOf<CustomNode | undefined>();
        expectTypeOf(edge.value).toEqualTypeOf<CustomEdge | undefined>();
        expectTypeOf(internal.value).toEqualTypeOf<InternalNode<CustomNode> | undefined>();
        expectTypeOf(nd.value?.data).toEqualTypeOf<CustomNodeData | undefined>();
        expectTypeOf(ed.value?.data).toEqualTypeOf<CustomEdgeData | undefined>();
        expectTypeOf(conn.value.fromNode).toMatchTypeOf<InternalNode<CustomNode> | null>();

        if (internal.value && isInternalNode<CustomNode>(internal.value)) {
          expectTypeOf(internal.value.internals.userNode).toEqualTypeOf<CustomNode>();
        }

        captured = {
          inst,
          nodeCount: nd.value?.data.count,
          edgeWeight: ed.value?.data?.weight,
          internalPosX: internal.value?.internals.positionAbsolute.x,
        };
        return () => null;
      },
    });

    const Parent = defineComponent({
      setup() {
        setupVueFlow<CustomNode, CustomEdge>({ nodes: sampleNodes, edges: sampleEdges });
        return () => h(Child);
      },
    });

    const m = await mountComponent(Parent);
    expect(captured.nodeCount).toBe(1);
    expect(captured.edgeWeight).toBe(3);
    expect(captured.internalPosX).toBe(0);
    expect(added).toHaveLength(2);
    expect(reconnected).toHaveLength(1);
    m.unmount();
  });

  // Ported from /tmp/xyflow-ref/examples/vue/src/generic-tests/view-props/*
  it('clamps defaultViewport to minZoom/maxZoom and node positions to nodeExtent', async () => {
    const aboveMax = await mountFlow({
      maxZoom: 1.5,
      defaultViewport: { x: 0, y: 0, zoom: 2 },
      nodes: [{ id: '1', data: { label: '1' }, position: { x: 100, y: 100 } }],
    });
    expect(aboveMax.instance.getViewport().zoom).toBe(1.5);
    aboveMax.unmount();

    const belowMin = await mountFlow({
      minZoom: 1,
      defaultViewport: { x: 0, y: 0, zoom: 0.2 },
      nodes: [{ id: '1', data: { label: '1' }, position: { x: 100, y: 100 } }],
    });
    expect(belowMin.instance.getViewport().zoom).toBe(1);
    belowMin.unmount();

    const extentFlow = await mountFlow({
      nodeExtent: [
        [0, 0],
        [300, 300],
      ],
      defaultViewport: { x: 0, y: 0, zoom: 1 },
      nodes: [{ id: '1', data: { label: '1' }, position: { x: 500, y: 500 }, measured: { width: 100, height: 40 } }],
    });
    const pos = extentFlow.instance.getInternalNode('1')!.internals.positionAbsolute;
    expect(pos.x).toBeLessThanOrEqual(300);
    expect(pos.y).toBeLessThanOrEqual(300);
    extentFlow.unmount();
  });

  // Ported from /tmp/xyflow-ref/examples/vue/src/generic-tests/background/negative-offset.ts & minimap-style-dimensions.ts
  it('mounts upstream Background negative-offset and MiniMap style-dimensions configs', async () => {
    const flow = await mountFlow(
      {
        id: 'upstream-bg-mm',
        nodes: [
          { id: 'a', data: { label: 'a' }, position: { x: 0, y: 0 }, measured: { width: 100, height: 40 } },
          { id: 'b', data: { label: 'b' }, position: { x: 400, y: 300 }, measured: { width: 100, height: 40 } },
        ],
      },
      () => [
        h(Background, { gap: 20, offset: -25 }),
        h(MiniMap, { style: { width: '240px', height: '180px' } }),
      ],
      {
        rectResolver: (el) => (el.classList.contains('wasm-flow__minimap-svg') ? makeRect(0, 0, 240, 180) : null),
      },
    );

    const pattern = flow.container.querySelector('#pattern-upstream-bg-mm')!;
    expect(pattern.getAttribute('patternTransform')).toContain('translate(');
    const svg = flow.container.querySelector('.wasm-flow__minimap-svg')!;
    expect(svg.getAttribute('width')).toBe('240');
    expect(svg.getAttribute('height')).toBe('180');
    flow.unmount();
  });

  // Ported from /tmp/xyflow-ref/examples/vue/src/generic-tests/edges/reconnect.ts & view-props/snap-to-grid.ts
  it('mounts upstream reconnect and snap-to-grid configs cleanly', async () => {
    const flow = await mountFlow({
      fitView: true,
      snapToGrid: true,
      snapGrid: [100, 100],
      multiSelectionKeyCode: 's',
      deleteKeyCode: 'd',
      onReconnect: () => {},
      nodes: [
        { id: 'rc-1', data: { label: '1' }, position: { x: 0, y: 0 }, type: 'input', measured: { width: 100, height: 40 } },
        { id: 'rc-2', data: { label: '2' }, position: { x: 0, y: 200 }, type: 'input', measured: { width: 100, height: 40 } },
        { id: 'rc-3', data: { label: '3' }, position: { x: 250, y: 100 }, measured: { width: 100, height: 40 } },
        { id: 'rc-4', data: { label: '4' }, position: { x: 250, y: 400 }, measured: { width: 100, height: 40 } },
      ],
      edges: [
        { id: 'reconnect-1', source: 'rc-1', target: 'rc-3', reconnectable: true },
        { id: 'reconnect-2', source: 'rc-2', target: 'rc-3', reconnectable: true },
        { id: 'reconnect-3', source: 'rc-1', target: 'rc-4', reconnectable: true, zIndex: 5 },
      ],
    });
    await nextTick();
    expect(flow.container.querySelectorAll('.wasm-flow__edge')).toHaveLength(3);
    expect(flow.container.querySelectorAll('.wasm-flow__edgeupdater')).toHaveLength(6);
    expect(flow.instance.getViewport().zoom).toBeGreaterThan(0);
    flow.unmount();
  });

  // Ported from /tmp/xyflow-ref/examples/vue/src/generic-tests/pane/interaction-disabled.ts & node-toolbar/general.ts
  it('mounts upstream interaction-disabled and node-toolbar configs cleanly', async () => {
    const flow = await mountFlow(
      {
        panOnDrag: false,
        panOnScroll: false,
        zoomOnScroll: false,
        zoomOnPinch: false,
        zoomOnDoubleClick: false,
        nodesDraggable: false,
        nodesConnectable: false,
        elementsSelectable: false,
        nodes: [{ id: '1', data: { label: '1' }, position: { x: 100, y: 100 }, measured: { width: 100, height: 40 } }],
      },
      () => [h(NodeToolbar, { nodeId: '1', isVisible: true, position: Position.Top }, () => 'Toolbar')],
    );

    expect(flow.container.querySelector('.wasm-flow__pane.draggable')).toBeNull();
    expect(flow.container.querySelector('.wasm-flow__node.draggable')).toBeNull();
    expect(flow.container.querySelector('.wasm-flow__node.selectable')).toBeNull();
    expect(flow.container.querySelector('.wasm-flow__node-toolbar')?.textContent).toBe('Toolbar');
    flow.unmount();
  });
});
