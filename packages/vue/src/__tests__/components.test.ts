// @vitest-environment jsdom
import { defineComponent, h, nextTick } from 'vue';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import {
  Background,
  BaseEdge,
  BezierEdge,
  ControlButton,
  Controls,
  EdgeLabelRenderer,
  EdgeText,
  EdgeToolbar,
  Handle,
  MiniMap,
  NodeResizeControl,
  NodeResizer,
  NodeToolbar,
  Panel,
  Position,
  ResizeControlVariant,
  SimpleBezierEdge,
  SmoothStepEdge,
  StepEdge,
  StraightEdge,
  ViewportPortal,
  VueFlow,
  VueFlowProvider,
  WasmFlow,
  useVueFlow,
  type Edge,
  type Node,
} from '../index';
import { ensureWasm, mountComponent } from './helpers';

beforeAll(() => {
  ensureWasm();
});

const sampleNodes: Node[] = [
  { id: '1', type: 'input', position: { x: 0, y: 0 }, data: { label: 'Start' }, measured: { width: 150, height: 40 } },
  {
    id: '2',
    type: 'custom',
    position: { x: 200, y: 120 },
    data: { label: 'Middle' },
    measured: { width: 150, height: 60 },
    selected: true,
  },
  { id: '3', type: 'output', position: { x: 400, y: 240 }, data: { label: 'End' }, measured: { width: 150, height: 40 } },
];

const sampleEdges: Edge[] = [
  { id: 'e1-2', source: '1', target: '2', type: 'default', label: 'bezier', animated: true, selected: true },
  { id: 'e2-3', source: '2', target: '3', type: 'smoothstep', label: 'smooth' },
];

const CustomNode = defineComponent({
  props: ['id', 'data', 'isConnectable'],
  setup(props) {
    return () =>
      h('div', { class: 'custom-node-inner' }, [
        h(NodeToolbar, { isVisible: true, position: Position.Top }, () => h('span', 'NTB')),
        h(NodeResizer, { isVisible: true }),
        h(Handle, { type: 'target', position: Position.Top, isConnectable: props.isConnectable }),
        h('span', String(props.data.label)),
        h(Handle, { type: 'source', position: Position.Bottom, id: 'out', isConnectable: 'single' }),
      ]);
  },
});

describe('@wasmflow-rs/vue components', () => {
  it('renders VueFlow / WasmFlow with built-in & custom nodes, edges, plugins, and portals', async () => {
    const onZoomIn = vi.fn();
    const onMiniMapNodeClick = vi.fn();
    let flowInst: any;

    const Comp = defineComponent({
      setup() {
        return () =>
          h('div', { style: 'width: 800px; height: 600px' }, [
            h(
              VueFlow,
              {
                id: 'test-flow',
                nodes: sampleNodes,
                edges: sampleEdges,
                nodeTypes: { custom: CustomNode },
                onInit: (inst: any) => {
                  flowInst = inst;
                },
              },
              () => [
                h(Background, { variant: 'dots' }),
                h(Controls, { onZoomIn }, { default: () => h(ControlButton, { label: 'Extra' }, () => 'X') }),
                h(MiniMap, {
                  style: { width: '180px', height: '120px' },
                  nodeColor: (n: any) => (n.id === '1' ? '#ff0000' : '#00ff00'),
                  nodeClassName: (n: any) => `mm-${n.id}`,
                  onNodeClick: onMiniMapNodeClick,
                }),
                h(Panel, { position: 'top-right' }, () => h('span', 'HUD')),
                h(ViewportPortal, null, () => h('div', { class: 'vp-portal-child' }, 'Portal')),
                h(EdgeLabelRenderer, null, () => h('div', { class: 'elr-child' }, 'EdgeLabel')),
                h(EdgeToolbar, { edgeId: 'e1-2', x: 100, y: 60, isVisible: true }, () => h('span', 'ETB')),
              ],
            ),
          ]);
      },
    });

    const m = await mountComponent(Comp);
    await nextTick();

    // Alias check
    expect(WasmFlow).toBe(VueFlow);
    expect(flowInst).toBeTruthy();

    // Nodes & handles
    expect(m.container.querySelectorAll('.wasm-flow__node')).toHaveLength(3);
    expect(m.container.querySelector('.wasm-flow__node-input')?.textContent).toContain('Start');
    expect(m.container.querySelector('.wasm-flow__node-output')?.textContent).toContain('End');
    expect(m.container.querySelectorAll('.wasm-flow__handle').length).toBeGreaterThanOrEqual(4);

    // Edges & labels
    expect(m.container.querySelectorAll('.wasm-flow__edge')).toHaveLength(2);
    expect(m.container.querySelectorAll('.wasm-flow__edge-text')).toHaveLength(2);

    // Background pattern
    expect(m.container.querySelector('.wasm-flow__background pattern')?.id).toBe('pattern-test-flow');

    // Controls + extra button
    expect(m.container.querySelectorAll('.wasm-flow__controls-button')).toHaveLength(5);
    (m.container.querySelector('.wasm-flow__controls-zoomin') as HTMLButtonElement).click();
    expect(onZoomIn).toHaveBeenCalledTimes(1);

    // MiniMap
    const mmSvg = m.container.querySelector('.wasm-flow__minimap-svg') as SVGSVGElement;
    expect(mmSvg.getAttribute('width')).toBe('180');
    expect(mmSvg.getAttribute('height')).toBe('120');
    expect(mmSvg.querySelector('title')).not.toBeNull();
    expect(mmSvg.querySelectorAll('.wasm-flow__minimap-node')).toHaveLength(3);
    expect(mmSvg.querySelector('.mm-1')).not.toBeNull();

    // NodeResizer (4 lines + 4 handles)
    expect(m.container.querySelectorAll('.wasm-flow__resize-control.line')).toHaveLength(4);
    expect(m.container.querySelectorAll('.wasm-flow__resize-control.handle')).toHaveLength(4);

    // NodeToolbar teleports directly into root .wasm-flow (NOT inside .wasm-flow__viewport)
    const root = m.container.querySelector('.wasm-flow')!;
    const viewport = m.container.querySelector('.wasm-flow__viewport')!;
    const ntb = m.container.querySelector('.wasm-flow__node-toolbar')!;
    expect(root.contains(ntb)).toBe(true);
    expect(viewport.contains(ntb)).toBe(false);

    // ViewportPortal, EdgeLabelRenderer, EdgeToolbar live INSIDE transformed viewport
    expect(viewport.contains(m.container.querySelector('.vp-portal-child'))).toBe(true);
    expect(viewport.contains(m.container.querySelector('.elr-child'))).toBe(true);
    expect(viewport.contains(m.container.querySelector('.wasm-flow__edge-toolbar'))).toBe(true);

    // Panel
    expect(m.container.querySelector('.wasm-flow__panel.top.right')?.textContent).toContain('HUD');

    // ConnectionLine renders when connection is active
    flowInst.updateConnection({
      inProgress: true,
      isValid: true,
      from: { x: 10, y: 10 },
      fromHandle: { id: null, nodeId: '1', type: 'source', position: Position.Bottom, x: 10, y: 10, width: 6, height: 6 },
      fromPosition: Position.Bottom,
      fromNode: flowInst.getInternalNode('1'),
      to: { x: 120, y: 80 },
      toHandle: null,
      toPosition: Position.Top,
      toNode: null,
      pointer: { x: 120, y: 80 },
    });
    await nextTick();
    expect(m.container.querySelector('.wasm-flow__connectionline path')).not.toBeNull();

    // MiniMap click event
    const mmNode = m.container.querySelector('.wasm-flow__minimap-node')!;
    mmNode.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    expect(onMiniMapNodeClick).toHaveBeenCalledTimes(1);

    m.unmount();
  });

  it('omits MiniMap <title> when ariaLabel is null and supports standalone Background variants', async () => {
    const Comp = defineComponent({
      setup() {
        return () =>
          h(VueFlow, { nodes: sampleNodes }, () => [
            h(Background, { id: 'lines', variant: 'lines' }),
            h(Background, { id: 'cross', variant: 'cross' }),
            h(MiniMap, { ariaLabel: null }),
          ]);
      },
    });
    const m = await mountComponent(Comp);
    expect(m.container.querySelectorAll('.wasm-flow__background-pattern.lines')).toHaveLength(1);
    expect(m.container.querySelectorAll('.wasm-flow__background-pattern.cross')).toHaveLength(1);
    expect(m.container.querySelector('.wasm-flow__minimap-svg title')).toBeNull();
    m.unmount();
  });

  it('shares a store across siblings via VueFlowProvider', async () => {
    let readerCount = -1;
    const Reader = defineComponent({
      setup() {
        const { nodes } = useVueFlow();
        return () => {
          readerCount = nodes.value.length;
          return h('span', { class: 'reader' }, String(nodes.value.length));
        };
      },
    });
    const App = defineComponent({
      setup() {
        return () =>
          h(VueFlowProvider, { nodes: sampleNodes, edges: sampleEdges }, () => [
            h(Reader),
            h(VueFlow),
          ]);
      },
    });
    const m = await mountComponent(App);
    expect(readerCount).toBe(3);
    expect(m.container.querySelector('.reader')?.textContent).toBe('3');
    m.unmount();
  });

  it('renders all edge components and NodeResizeControl directly', async () => {
    const edgeProps = {
      id: 'e',
      source: '1',
      target: '2',
      sourceX: 0,
      sourceY: 0,
      targetX: 100,
      targetY: 100,
      sourcePosition: Position.Bottom,
      targetPosition: Position.Top,
      label: 'lbl',
    };

    const Comp = defineComponent({
      setup() {
        return () =>
          h(VueFlow, { nodes: [sampleNodes[0]] }, () => [
            h('svg', [
              h(BaseEdge, { path: 'M0,0 L10,10', label: 'base', labelX: 5, labelY: 5 }),
              h(BezierEdge, edgeProps),
              h(SimpleBezierEdge, edgeProps),
              h(SmoothStepEdge, edgeProps),
              h(StepEdge, edgeProps),
              h(StraightEdge, edgeProps),
              h(EdgeText, { x: 20, y: 20, label: 'et' }),
            ]),
            h(NodeResizeControl, { nodeId: '1', variant: ResizeControlVariant.Line, position: 'right' }),
          ]);
      },
    });
    const m = await mountComponent(Comp);
    expect(m.container.querySelectorAll('.wasm-flow__edge-path')).toHaveLength(6);
    expect(m.container.querySelectorAll('.wasm-flow__edge-text')).toHaveLength(7);
    expect(m.container.querySelector('.wasm-flow__resize-control.line.right')).not.toBeNull();
    m.unmount();
  });
});
