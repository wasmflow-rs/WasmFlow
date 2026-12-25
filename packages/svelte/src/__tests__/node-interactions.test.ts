// @vitest-environment jsdom
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import type { Node } from '../lib/index.js';
import DragHandleNode from './fixtures/DragHandleNode.svelte';
import FlowHarness, { type FlowHarnessHandle } from './fixtures/FlowHarness.svelte';
import {
  cleanupMounted,
  dispatchPointer,
  ensureWasmInit,
  mockFlowLayout,
  mountFixture,
} from './helpers.js';

beforeAll(() => ensureWasmInit());
afterEach(() => cleanupMounted());

describe('node interactions', () => {
  it('fires onnodedragstart, onnodedrag, and onnodedragstop and updates node position & transform', () => {
    const onDragStart = vi.fn();
    const onDrag = vi.fn();
    const onDragStop = vi.fn();
    let handle!: FlowHarnessHandle;

    const nodes: Node[] = [
      { id: '1', position: { x: 10, y: 20 }, data: { label: 'DragMe' }, measured: { width: 100, height: 40 } },
    ];

    const { target } = mountFixture(FlowHarness, {
      flowProps: {
        width: 800,
        height: 600,
        nodes,
        edges: [],
        autoPanOnNodeDrag: false,
        onnodedragstart: onDragStart,
        onnodedrag: onDrag,
        onnodedragstop: onDragStop,
      },
      onReady: (h) => {
        handle = h;
      },
    });

    mockFlowLayout(target, { nodes: { '1': { x: 10, y: 20, width: 100, height: 40 } } });
    const nodeEl = target.querySelector('.wasm-flow__node[data-id="1"]') as HTMLDivElement;

    dispatchPointer(nodeEl, 'pointerdown', { clientX: 50, clientY: 40 });
    dispatchPointer(document, 'pointermove', { clientX: 150, clientY: 90 });
    dispatchPointer(document, 'pointerup', { clientX: 150, clientY: 90 });

    expect(onDragStart).toHaveBeenCalledTimes(1);
    expect(onDrag).toHaveBeenCalledTimes(1);
    expect(onDragStop).toHaveBeenCalledTimes(1);
    expect(onDragStart.mock.calls[0][0].targetNode.id).toBe('1');
    expect(onDragStop.mock.calls[0][0].nodes.map((n: Node) => n.id)).toEqual(['1']);

    const pos = handle.flow.getNode('1')?.position;
    expect(pos?.x).toBe(110);
    expect(pos?.y).toBe(70);
    expect(nodeEl.style.transform).toBe('translate(110px, 70px)');
    expect(handle.store.dragging).toBe(false);
  });

  it('snaps dragged positions to snapGrid multiples', () => {
    let handle!: FlowHarnessHandle;
    const { target } = mountFixture(FlowHarness, {
      flowProps: {
        width: 800,
        height: 600,
        nodes: [{ id: '1', position: { x: 0, y: 0 }, data: { label: 'Snap' }, measured: { width: 100, height: 40 } }],
        edges: [],
        snapGrid: [25, 50],
        autoPanOnNodeDrag: false,
      },
      onReady: (h) => {
        handle = h;
      },
    });

    mockFlowLayout(target, { nodes: { '1': { x: 0, y: 0, width: 100, height: 40 } } });
    const nodeEl = target.querySelector('.wasm-flow__node[data-id="1"]') as HTMLDivElement;

    dispatchPointer(nodeEl, 'pointerdown', { clientX: 10, clientY: 10 });
    dispatchPointer(document, 'pointermove', { clientX: 46, clientY: 88 });
    dispatchPointer(document, 'pointerup', { clientX: 46, clientY: 88 });

    const pos = handle.flow.getNode('1')?.position;
    expect(pos!.x % 25).toBe(0);
    expect(pos!.y % 50).toBe(0);
    expect(pos).toEqual({ x: 25, y: 100 });
  });

  it('respects nodeDragThreshold before starting drag', () => {
    const onDragStart = vi.fn();
    const onDrag = vi.fn();
    const onDragStop = vi.fn();
    let handle!: FlowHarnessHandle;

    const { target } = mountFixture(FlowHarness, {
      flowProps: {
        width: 800,
        height: 600,
        nodes: [{ id: '1', position: { x: 0, y: 0 }, data: { label: 'Threshold' }, measured: { width: 100, height: 40 } }],
        edges: [],
        nodeDragThreshold: 20,
        autoPanOnNodeDrag: false,
        onnodedragstart: onDragStart,
        onnodedrag: onDrag,
        onnodedragstop: onDragStop,
      },
      onReady: (h) => {
        handle = h;
      },
    });

    mockFlowLayout(target, { nodes: { '1': { x: 0, y: 0, width: 100, height: 40 } } });
    const nodeEl = target.querySelector('.wasm-flow__node[data-id="1"]') as HTMLDivElement;

    // Move within threshold (distance 10 < 20)
    dispatchPointer(nodeEl, 'pointerdown', { clientX: 50, clientY: 50 });
    dispatchPointer(document, 'pointermove', { clientX: 60, clientY: 50 });
    expect(onDragStart).not.toHaveBeenCalled();
    expect(onDrag).not.toHaveBeenCalled();

    // Move beyond threshold (distance 30 > 20)
    dispatchPointer(document, 'pointermove', { clientX: 80, clientY: 50 });
    expect(onDragStart).toHaveBeenCalledTimes(1);
    expect(onDrag).toHaveBeenCalledTimes(1);
    expect(handle.flow.getNode('1')?.position.x).toBe(30);
    expect(handle.store.viewport.x).toBe(0);

    // Subsequent move tracks exact pointer delta without panning the viewport
    dispatchPointer(document, 'pointermove', { clientX: 100, clientY: 50 });
    dispatchPointer(document, 'pointerup', { clientX: 100, clientY: 50 });
    expect(onDragStop).toHaveBeenCalledTimes(1);
    expect(handle.flow.getNode('1')?.position.x).toBe(50);
    expect(handle.store.viewport.x).toBe(0);
  });

  it('clamps dragging within nodeExtent', () => {
    let handle!: FlowHarnessHandle;
    const { target } = mountFixture(FlowHarness, {
      flowProps: {
        width: 800,
        height: 600,
        nodes: [{ id: '1', position: { x: 50, y: 50 }, data: { label: 'Bounded' }, measured: { width: 100, height: 40 } }],
        edges: [],
        nodeExtent: [
          [0, 0],
          [200, 150],
        ],
        autoPanOnNodeDrag: false,
      },
      onReady: (h) => {
        handle = h;
      },
    });

    mockFlowLayout(target, { nodes: { '1': { x: 50, y: 50, width: 100, height: 40 } } });
    const nodeEl = target.querySelector('.wasm-flow__node[data-id="1"]') as HTMLDivElement;

    dispatchPointer(nodeEl, 'pointerdown', { clientX: 60, clientY: 60 });
    dispatchPointer(document, 'pointermove', { clientX: 500, clientY: 500 });
    dispatchPointer(document, 'pointerup', { clientX: 500, clientY: 500 });

    const pos = handle.flow.getNode('1')?.position;
    expect(pos?.x).toBe(100);
    expect(pos?.y).toBe(110);

    dispatchPointer(nodeEl, 'pointerdown', { clientX: 120, clientY: 120 });
    dispatchPointer(document, 'pointermove', { clientX: -300, clientY: -300 });
    dispatchPointer(document, 'pointerup', { clientX: -300, clientY: -300 });

    expect(handle.flow.getNode('1')?.position).toEqual({ x: 0, y: 0 });
  });

  it('allows drag only from dragHandle selector and ignores other descendants', () => {
    const onDragStart = vi.fn();
    let handle!: FlowHarnessHandle;

    const { target } = mountFixture(FlowHarness, {
      flowProps: {
        width: 800,
        height: 600,
        nodeTypes: { dh: DragHandleNode },
        nodes: [
          {
            id: '1',
            type: 'dh',
            dragHandle: '.my-drag-handle',
            position: { x: 10, y: 10 },
            data: { label: 'WithHandle' },
            measured: { width: 120, height: 50 },
          },
        ],
        edges: [],
        autoPanOnNodeDrag: false,
        onnodedragstart: onDragStart,
      },
      onReady: (h) => {
        handle = h;
      },
    });

    mockFlowLayout(target, { nodes: { '1': { x: 10, y: 10, width: 120, height: 50 } } });
    const bodyEl = target.querySelector('[data-testid="dh-body-1"]') as HTMLElement;
    const gripEl = target.querySelector('[data-testid="dh-handle-1"]') as HTMLElement;

    // Outside dragHandle -> no drag
    dispatchPointer(bodyEl, 'pointerdown', { clientX: 20, clientY: 20 });
    dispatchPointer(document, 'pointermove', { clientX: 120, clientY: 120 });
    dispatchPointer(document, 'pointerup', { clientX: 120, clientY: 120 });
    expect(onDragStart).not.toHaveBeenCalled();
    expect(handle.flow.getNode('1')?.position).toEqual({ x: 10, y: 10 });

    // Inside dragHandle -> drags normally
    dispatchPointer(gripEl, 'pointerdown', { clientX: 20, clientY: 20 });
    dispatchPointer(document, 'pointermove', { clientX: 70, clientY: 50 });
    dispatchPointer(document, 'pointerup', { clientX: 70, clientY: 50 });
    expect(onDragStart).toHaveBeenCalledTimes(1);
    expect(handle.flow.getNode('1')?.position).toEqual({ x: 60, y: 40 });
  });

  it('blocks dragging from default .nodrag and custom noDragClass elements', () => {
    const onDragStart = vi.fn();
    let handle!: FlowHarnessHandle;

    const { target } = mountFixture(FlowHarness, {
      flowProps: {
        width: 800,
        height: 600,
        nodeTypes: { dh: DragHandleNode },
        noDragClass: 'custom-blocked',
        nodes: [
          {
            id: '1',
            type: 'dh',
            position: { x: 0, y: 0 },
            data: { label: 'NoDragTest' },
            measured: { width: 120, height: 50 },
          },
        ],
        edges: [],
        autoPanOnNodeDrag: false,
        onnodedragstart: onDragStart,
      },
      onReady: (h) => {
        handle = h;
      },
    });

    mockFlowLayout(target, { nodes: { '1': { x: 0, y: 0, width: 120, height: 50 } } });
    const blockedEl = target.querySelector('[data-testid="dh-custom-nodrag-1"]') as HTMLElement;
    const bodyEl = target.querySelector('[data-testid="dh-body-1"]') as HTMLElement;

    dispatchPointer(blockedEl, 'pointerdown', { clientX: 10, clientY: 10 });
    dispatchPointer(document, 'pointermove', { clientX: 90, clientY: 90 });
    dispatchPointer(document, 'pointerup', { clientX: 90, clientY: 90 });
    expect(onDragStart).not.toHaveBeenCalled();

    // Non-blocked element still drags
    dispatchPointer(bodyEl, 'pointerdown', { clientX: 10, clientY: 10 });
    dispatchPointer(document, 'pointermove', { clientX: 40, clientY: 30 });
    dispatchPointer(document, 'pointerup', { clientX: 40, clientY: 30 });
    expect(onDragStart).toHaveBeenCalledTimes(1);
    expect(handle.flow.getNode('1')?.position).toEqual({ x: 30, y: 20 });

    // Default .nodrag also blocks when noDragClass is default
    cleanupMounted();
    onDragStart.mockClear();
    const { target: t2 } = mountFixture(FlowHarness, {
      flowProps: {
        width: 800,
        height: 600,
        nodeTypes: { dh: DragHandleNode },
        nodes: [{ id: '2', type: 'dh', position: { x: 0, y: 0 }, data: { label: 'D' }, measured: { width: 100, height: 40 } }],
        edges: [],
        autoPanOnNodeDrag: false,
        onnodedragstart: onDragStart,
      },
    });
    mockFlowLayout(t2, { nodes: { '2': { x: 0, y: 0, width: 100, height: 40 } } });
    const nodragEl = t2.querySelector('[data-testid="dh-nodrag-2"]') as HTMLElement;
    dispatchPointer(nodragEl, 'pointerdown', { clientX: 10, clientY: 10 });
    dispatchPointer(document, 'pointermove', { clientX: 80, clientY: 80 });
    dispatchPointer(document, 'pointerup', { clientX: 80, clientY: 80 });
    expect(onDragStart).not.toHaveBeenCalled();
  });

  it('prevents dragging when nodesDraggable is false or node.draggable is false', () => {
    const onDragStart = vi.fn();
    let handle!: FlowHarnessHandle;

    const { target } = mountFixture(FlowHarness, {
      flowProps: {
        width: 800,
        height: 600,
        nodesDraggable: false,
        nodes: [
          { id: '1', position: { x: 0, y: 0 }, data: { label: 'GlobalOff' }, measured: { width: 100, height: 40 } },
          { id: '2', position: { x: 150, y: 0 }, draggable: true, data: { label: 'OverrideOn' }, measured: { width: 100, height: 40 } },
        ],
        edges: [],
        autoPanOnNodeDrag: false,
        onnodedragstart: onDragStart,
      },
      onReady: (h) => {
        handle = h;
      },
    });

    mockFlowLayout(target, {
      nodes: {
        '1': { x: 0, y: 0, width: 100, height: 40 },
        '2': { x: 150, y: 0, width: 100, height: 40 },
      },
    });

    const node1 = target.querySelector('.wasm-flow__node[data-id="1"]') as HTMLDivElement;
    const node2 = target.querySelector('.wasm-flow__node[data-id="2"]') as HTMLDivElement;
    expect(node1.classList.contains('draggable')).toBe(false);
    expect(node2.classList.contains('draggable')).toBe(true);

    dispatchPointer(node1, 'pointerdown', { clientX: 10, clientY: 10 });
    dispatchPointer(document, 'pointermove', { clientX: 100, clientY: 100 });
    dispatchPointer(document, 'pointerup', { clientX: 100, clientY: 100 });
    expect(onDragStart).not.toHaveBeenCalled();

    dispatchPointer(node2, 'pointerdown', { clientX: 160, clientY: 10 });
    dispatchPointer(document, 'pointermove', { clientX: 200, clientY: 40 });
    dispatchPointer(document, 'pointerup', { clientX: 200, clientY: 40 });
    expect(onDragStart).toHaveBeenCalledTimes(1);
    expect(handle.flow.getNode('2')?.position).toEqual({ x: 190, y: 30 });
  });

  it('honors selectNodesOnDrag={false} vs selectNodesOnDrag={true}', () => {
    let handle!: FlowHarnessHandle;
    const { target } = mountFixture(FlowHarness, {
      flowProps: {
        width: 800,
        height: 600,
        selectNodesOnDrag: false,
        nodes: [{ id: '1', position: { x: 0, y: 0 }, data: { label: 'NoSelectDrag' }, measured: { width: 100, height: 40 } }],
        edges: [],
        autoPanOnNodeDrag: false,
      },
      onReady: (h) => {
        handle = h;
      },
    });

    mockFlowLayout(target, { nodes: { '1': { x: 0, y: 0, width: 100, height: 40 } } });
    const nodeEl = target.querySelector('.wasm-flow__node[data-id="1"]') as HTMLDivElement;

    dispatchPointer(nodeEl, 'pointerdown', { clientX: 20, clientY: 20 });
    dispatchPointer(document, 'pointermove', { clientX: 70, clientY: 50 });
    expect(handle.flow.getNode('1')?.selected).toBeFalsy();
    dispatchPointer(document, 'pointerup', { clientX: 70, clientY: 50 });
    expect(handle.flow.getNode('1')?.position).toEqual({ x: 50, y: 30 });

    // Compare with selectNodesOnDrag={true}
    cleanupMounted();
    let handle2!: FlowHarnessHandle;
    const { target: t2 } = mountFixture(FlowHarness, {
      flowProps: {
        width: 800,
        height: 600,
        selectNodesOnDrag: true,
        nodes: [{ id: '1', position: { x: 0, y: 0 }, data: { label: 'SelectDrag' }, measured: { width: 100, height: 40 } }],
        edges: [],
        autoPanOnNodeDrag: false,
      },
      onReady: (h) => {
        handle2 = h;
      },
    });
    mockFlowLayout(t2, { nodes: { '1': { x: 0, y: 0, width: 100, height: 40 } } });
    const nodeEl2 = t2.querySelector('.wasm-flow__node[data-id="1"]') as HTMLDivElement;
    dispatchPointer(nodeEl2, 'pointerdown', { clientX: 20, clientY: 20 });
    dispatchPointer(document, 'pointermove', { clientX: 70, clientY: 50 });
    expect(handle2.flow.getNode('1')?.selected).toBe(true);
    dispatchPointer(document, 'pointerup', { clientX: 70, clientY: 50 });
  });

  it('drags multiple selected nodes together preserving relative offsets', () => {
    const onDragStop = vi.fn();
    let handle!: FlowHarnessHandle;
    const { target } = mountFixture(FlowHarness, {
      flowProps: {
        width: 800,
        height: 600,
        nodes: [
          { id: '1', position: { x: 0, y: 0 }, selected: true, data: { label: 'A' }, measured: { width: 100, height: 40 } },
          { id: '2', position: { x: 150, y: 50 }, selected: true, data: { label: 'B' }, measured: { width: 100, height: 40 } },
          { id: '3', position: { x: 300, y: 0 }, selected: false, data: { label: 'C' }, measured: { width: 100, height: 40 } },
        ],
        edges: [],
        autoPanOnNodeDrag: false,
        onnodedragstop: onDragStop,
      },
      onReady: (h) => {
        handle = h;
      },
    });

    mockFlowLayout(target, {
      nodes: {
        '1': { x: 0, y: 0, width: 100, height: 40 },
        '2': { x: 150, y: 50, width: 100, height: 40 },
        '3': { x: 300, y: 0, width: 100, height: 40 },
      },
    });

    const node1 = target.querySelector('.wasm-flow__node[data-id="1"]') as HTMLDivElement;
    dispatchPointer(node1, 'pointerdown', { clientX: 10, clientY: 10 });
    dispatchPointer(document, 'pointermove', { clientX: 60, clientY: 40 });
    dispatchPointer(document, 'pointerup', { clientX: 60, clientY: 40 });

    expect(handle.flow.getNode('1')?.position).toEqual({ x: 50, y: 30 });
    expect(handle.flow.getNode('2')?.position).toEqual({ x: 200, y: 80 });
    expect(handle.flow.getNode('3')?.position).toEqual({ x: 300, y: 0 });
    expect(onDragStop.mock.calls[0][0].nodes.map((n: Node) => n.id).sort()).toEqual(['1', '2']);
  });
});
