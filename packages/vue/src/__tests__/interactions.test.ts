// @vitest-environment jsdom
import { defineComponent, h, nextTick } from 'vue';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { Handle, Position, type Node } from '../index';
import { dispatchMouse, dispatchPointer, ensureWasm, mountFlow } from './helpers';

beforeAll(() => {
  ensureWasm();
});

const baseNodes: Node[] = [
  { id: '1', position: { x: 100, y: 100 }, data: { label: 'One' }, measured: { width: 100, height: 40 } },
  { id: '2', position: { x: 300, y: 100 }, data: { label: 'Two' }, measured: { width: 100, height: 40 } },
];

describe('@wasmflow-rs/vue node interactions', () => {
  it('drags a node and emits nodeDragStart, nodeDrag, and nodeDragStop', async () => {
    const onDragStart = vi.fn();
    const onDrag = vi.fn();
    const onDragStop = vi.fn();
    const flow = await mountFlow({
      nodes: baseNodes,
      nodeDragThreshold: 0,
      onNodeDragStart: onDragStart,
      onNodeDrag: onDrag,
      onNodeDragStop: onDragStop,
    });

    const nodeEl = flow.container.querySelector('.wasm-flow__node[data-id="1"]') as HTMLElement;
    dispatchPointer(nodeEl, 'pointerdown', { clientX: 120, clientY: 120 });
    await nextTick();
    dispatchPointer(document, 'pointermove', { clientX: 170, clientY: 155 });
    await nextTick();
    dispatchPointer(document, 'pointerup', { clientX: 170, clientY: 155, buttons: 0 });
    await nextTick();

    expect(onDragStart).toHaveBeenCalledTimes(1);
    expect(onDrag).toHaveBeenCalled();
    expect(onDragStop).toHaveBeenCalledTimes(1);
    expect(flow.instance.getNode('1')?.position).toEqual({ x: 150, y: 135 });
    expect(flow.instance.getNode('1')?.dragging).toBe(false);
    flow.unmount();
  });

  it('snaps dragged nodes to snapGrid when snapToGrid is enabled', async () => {
    const flow = await mountFlow({
      nodes: [{ id: '1', position: { x: 0, y: 0 }, data: { label: 'Snap' }, measured: { width: 100, height: 40 } }],
      snapToGrid: true,
      snapGrid: [25, 25],
      nodeDragThreshold: 0,
    });

    const nodeEl = flow.container.querySelector('.wasm-flow__node[data-id="1"]') as HTMLElement;
    dispatchPointer(nodeEl, 'pointerdown', { clientX: 10, clientY: 10 });
    dispatchPointer(document, 'pointermove', { clientX: 48, clientY: 71 });
    dispatchPointer(document, 'pointerup', { clientX: 48, clientY: 71, buttons: 0 });
    await nextTick();

    // Delta (+38, +61) snaps to (50, 50) on [25, 25] grid
    expect(flow.instance.getNode('1')?.position).toEqual({ x: 50, y: 50 });
    flow.unmount();
  });

  it('respects nodeDragThreshold before initiating drag', async () => {
    const onDragStart = vi.fn();
    const onDrag = vi.fn();
    const flow = await mountFlow({
      nodes: [{ id: '1', position: { x: 100, y: 100 }, data: { label: 'Thresh' }, measured: { width: 100, height: 40 } }],
      nodeDragThreshold: 20,
      onNodeDragStart: onDragStart,
      onNodeDrag: onDrag,
    });

    const nodeEl = flow.container.querySelector('.wasm-flow__node[data-id="1"]') as HTMLElement;
    dispatchPointer(nodeEl, 'pointerdown', { clientX: 100, clientY: 100 });
    dispatchPointer(document, 'pointermove', { clientX: 110, clientY: 105 });
    await nextTick();
    expect(onDragStart).not.toHaveBeenCalled();
    expect(flow.instance.getNode('1')?.position).toEqual({ x: 100, y: 100 });

    dispatchPointer(document, 'pointermove', { clientX: 140, clientY: 100 });
    await nextTick();
    expect(onDragStart).toHaveBeenCalledTimes(1);
    expect(onDrag).toHaveBeenCalled();
    expect(flow.instance.getNode('1')?.position).toEqual({ x: 140, y: 100 });

    dispatchPointer(document, 'pointerup', { clientX: 140, clientY: 100, buttons: 0 });
    flow.unmount();
  });

  it('clamps node movement inside nodeExtent', async () => {
    const flow = await mountFlow({
      nodes: [{ id: '1', position: { x: 50, y: 50 }, data: { label: 'Bound' }, measured: { width: 100, height: 50 } }],
      nodeExtent: [
        [0, 0],
        [200, 150],
      ],
      nodeDragThreshold: 0,
    });

    const nodeEl = flow.container.querySelector('.wasm-flow__node[data-id="1"]') as HTMLElement;
    dispatchPointer(nodeEl, 'pointerdown', { clientX: 60, clientY: 60 });
    dispatchPointer(document, 'pointermove', { clientX: 400, clientY: 400 });
    dispatchPointer(document, 'pointerup', { clientX: 400, clientY: 400, buttons: 0 });
    await nextTick();

    expect(flow.instance.getNode('1')?.position).toEqual({ x: 100, y: 100 });

    dispatchPointer(nodeEl, 'pointerdown', { clientX: 110, clientY: 110 });
    dispatchPointer(document, 'pointermove', { clientX: -200, clientY: -200 });
    dispatchPointer(document, 'pointerup', { clientX: -200, clientY: -200, buttons: 0 });
    await nextTick();

    expect(flow.instance.getNode('1')?.position).toEqual({ x: 0, y: 0 });
    flow.unmount();
  });

  it('restricts dragging to dragHandle selector when specified', async () => {
    const DragHandleNode = defineComponent({
      props: ['data'],
      setup(props) {
        return () =>
          h('div', { class: 'wrapper' }, [
            h('span', { class: 'body' }, String(props.data.label)),
            h('span', { class: 'custom-drag-handle' }, '::'),
          ]);
      },
    });

    const flow = await mountFlow({
      nodes: [
        {
          id: 'dh',
          type: 'dh',
          dragHandle: '.custom-drag-handle',
          position: { x: 100, y: 100 },
          data: { label: 'Handle' },
          measured: { width: 120, height: 50 },
        },
      ],
      nodeTypes: { dh: DragHandleNode },
      nodeDragThreshold: 0,
    });

    const bodyEl = flow.container.querySelector('.body') as HTMLElement;
    dispatchPointer(bodyEl, 'pointerdown', { clientX: 110, clientY: 110 });
    dispatchPointer(document, 'pointermove', { clientX: 210, clientY: 210 });
    dispatchPointer(document, 'pointerup', { clientX: 210, clientY: 210, buttons: 0 });
    await nextTick();
    expect(flow.instance.getNode('dh')?.position).toEqual({ x: 100, y: 100 });

    const handleEl = flow.container.querySelector('.custom-drag-handle') as HTMLElement;
    dispatchPointer(handleEl, 'pointerdown', { clientX: 110, clientY: 110 });
    dispatchPointer(document, 'pointermove', { clientX: 160, clientY: 140 });
    dispatchPointer(document, 'pointerup', { clientX: 160, clientY: 140, buttons: 0 });
    await nextTick();
    expect(flow.instance.getNode('dh')?.position).toEqual({ x: 150, y: 130 });
    flow.unmount();
  });

  it('prevents dragging when starting on an element with nodrag class', async () => {
    const NoDragNode = defineComponent({
      setup() {
        return () =>
          h('div', [
            h('button', { class: 'nodrag inner-btn' }, 'Click'),
            h(Handle, { type: 'source', position: Position.Bottom }),
          ]);
      },
    });

    const flow = await mountFlow({
      nodes: [{ id: 'nd', type: 'nd', position: { x: 40, y: 40 }, data: {}, measured: { width: 100, height: 40 } }],
      nodeTypes: { nd: NoDragNode },
      nodeDragThreshold: 0,
    });

    const btn = flow.container.querySelector('.inner-btn') as HTMLElement;
    dispatchPointer(btn, 'pointerdown', { clientX: 50, clientY: 50 });
    dispatchPointer(document, 'pointermove', { clientX: 150, clientY: 150 });
    dispatchPointer(document, 'pointerup', { clientX: 150, clientY: 150, buttons: 0 });
    await nextTick();
    expect(flow.instance.getNode('nd')?.position).toEqual({ x: 40, y: 40 });
    flow.unmount();
  });

  it('disables drag when nodesDraggable=false or node.draggable=false', async () => {
    const flow = await mountFlow({
      nodes: baseNodes,
      nodesDraggable: false,
      nodeDragThreshold: 0,
    });

    const node1 = flow.container.querySelector('.wasm-flow__node[data-id="1"]') as HTMLElement;
    expect(node1.classList.contains('draggable')).toBe(false);
    dispatchPointer(node1, 'pointerdown', { clientX: 100, clientY: 100 });
    dispatchPointer(document, 'pointermove', { clientX: 200, clientY: 200 });
    dispatchPointer(document, 'pointerup', { clientX: 200, clientY: 200, buttons: 0 });
    await nextTick();
    expect(flow.instance.getNode('1')?.position).toEqual({ x: 100, y: 100 });
    flow.unmount();

    const flow2 = await mountFlow({
      nodes: [
        { id: 'fixed', position: { x: 0, y: 0 }, data: {}, draggable: false, measured: { width: 100, height: 40 } },
        { id: 'free', position: { x: 200, y: 0 }, data: {}, draggable: true, measured: { width: 100, height: 40 } },
      ],
      nodesDraggable: true,
      nodeDragThreshold: 0,
    });

    const fixedEl = flow2.container.querySelector('.wasm-flow__node[data-id="fixed"]') as HTMLElement;
    dispatchPointer(fixedEl, 'pointerdown', { clientX: 10, clientY: 10 });
    dispatchPointer(document, 'pointermove', { clientX: 80, clientY: 80 });
    dispatchPointer(document, 'pointerup', { clientX: 80, clientY: 80, buttons: 0 });
    await nextTick();
    expect(flow2.instance.getNode('fixed')?.position).toEqual({ x: 0, y: 0 });

    const freeEl = flow2.container.querySelector('.wasm-flow__node[data-id="free"]') as HTMLElement;
    dispatchPointer(freeEl, 'pointerdown', { clientX: 210, clientY: 10 });
    dispatchPointer(document, 'pointermove', { clientX: 260, clientY: 40 });
    dispatchPointer(document, 'pointerup', { clientX: 260, clientY: 40, buttons: 0 });
    await nextTick();
    expect(flow2.instance.getNode('free')?.position).toEqual({ x: 250, y: 30 });
    flow2.unmount();
  });

  it('honors selectNodesOnDrag=true vs selectNodesOnDrag=false', async () => {
    const flowOn = await mountFlow({
      nodes: baseNodes,
      selectNodesOnDrag: true,
      nodeDragThreshold: 0,
    });
    const el1 = flowOn.container.querySelector('.wasm-flow__node[data-id="1"]') as HTMLElement;
    dispatchPointer(el1, 'pointerdown', { clientX: 100, clientY: 100 });
    dispatchPointer(document, 'pointermove', { clientX: 120, clientY: 120 });
    dispatchPointer(document, 'pointerup', { clientX: 120, clientY: 120, buttons: 0 });
    await nextTick();
    expect(flowOn.instance.getNode('1')?.selected).toBe(true);
    flowOn.unmount();

    const flowOff = await mountFlow({
      nodes: baseNodes,
      selectNodesOnDrag: false,
      nodeDragThreshold: 0,
    });
    const elOff = flowOff.container.querySelector('.wasm-flow__node[data-id="1"]') as HTMLElement;
    dispatchPointer(elOff, 'pointerdown', { clientX: 100, clientY: 100 });
    dispatchPointer(document, 'pointermove', { clientX: 120, clientY: 120 });
    dispatchPointer(document, 'pointerup', { clientX: 120, clientY: 120, buttons: 0 });
    await nextTick();
    expect(flowOff.instance.getNode('1')?.selected).toBeFalsy();
    expect(flowOff.instance.getNode('1')?.position).toEqual({ x: 120, y: 120 });
    flowOff.unmount();
  });

  it('emits node mouse and contextmenu events', async () => {
    const onClick = vi.fn();
    const onDblClick = vi.fn();
    const onEnter = vi.fn();
    const onMove = vi.fn();
    const onLeave = vi.fn();
    const onCtx = vi.fn();
    const flow = await mountFlow({
      nodes: baseNodes,
      onNodeClick: onClick,
      onNodeDoubleClick: onDblClick,
      onNodeMouseEnter: onEnter,
      onNodeMouseMove: onMove,
      onNodeMouseLeave: onLeave,
      onNodeContextMenu: onCtx,
    });

    const nodeEl = flow.container.querySelector('.wasm-flow__node[data-id="2"]') as HTMLElement;
    dispatchMouse(nodeEl, 'mouseenter');
    dispatchMouse(nodeEl, 'mousemove');
    dispatchMouse(nodeEl, 'click');
    dispatchMouse(nodeEl, 'dblclick');
    dispatchMouse(nodeEl, 'contextmenu');
    dispatchMouse(nodeEl, 'mouseleave');

    expect(onEnter).toHaveBeenCalledTimes(1);
    expect(onMove).toHaveBeenCalledTimes(1);
    expect(onClick).toHaveBeenCalledTimes(1);
    expect(onDblClick).toHaveBeenCalledTimes(1);
    expect(onCtx).toHaveBeenCalledTimes(1);
    expect(onLeave).toHaveBeenCalledTimes(1);
    expect(onClick.mock.calls[0][0].node.id).toBe('2');
    flow.unmount();
  });

  it('drags multiple selected nodes together', async () => {
    const flow = await mountFlow({
      nodes: [
        { id: '1', position: { x: 0, y: 0 }, data: {}, selected: true, measured: { width: 100, height: 40 } },
        { id: '2', position: { x: 200, y: 0 }, data: {}, selected: true, measured: { width: 100, height: 40 } },
        { id: '3', position: { x: 400, y: 0 }, data: {}, selected: false, measured: { width: 100, height: 40 } },
      ],
      nodeDragThreshold: 0,
    });

    const node1 = flow.container.querySelector('.wasm-flow__node[data-id="1"]') as HTMLElement;
    dispatchPointer(node1, 'pointerdown', { clientX: 20, clientY: 20 });
    dispatchPointer(document, 'pointermove', { clientX: 70, clientY: 50 });
    dispatchPointer(document, 'pointerup', { clientX: 70, clientY: 50, buttons: 0 });
    await nextTick();

    expect(flow.instance.getNode('1')?.position).toEqual({ x: 50, y: 30 });
    expect(flow.instance.getNode('2')?.position).toEqual({ x: 250, y: 30 });
    expect(flow.instance.getNode('3')?.position).toEqual({ x: 400, y: 0 });
    flow.unmount();
  });
});
