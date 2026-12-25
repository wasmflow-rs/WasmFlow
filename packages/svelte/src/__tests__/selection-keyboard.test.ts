// @vitest-environment jsdom
import { flushSync } from 'svelte';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { SelectionMode, type Edge, type Node } from '../lib/index.js';
import FlowHarness, { type FlowHarnessHandle } from './fixtures/FlowHarness.svelte';
import {
  cleanupMounted,
  dispatchKey,
  dispatchPointer,
  ensureWasmInit,
  mockFlowLayout,
  mountFixture,
} from './helpers.js';

beforeAll(() => ensureWasmInit());
afterEach(() => cleanupMounted());

describe('selection & keyboard a11y', () => {
  it('supports single node/edge selection and multi-selection with onselectionchange & useOnSelectionChange', () => {
    const onSelectionChange = vi.fn();
    const hookSelection = vi.fn();
    let handle!: FlowHarnessHandle;

    const { target } = mountFixture(FlowHarness, {
      flowProps: {
        width: 800,
        height: 600,
        nodes: [
          { id: '1', position: { x: 0, y: 0 }, data: { label: 'A' }, measured: { width: 100, height: 40 } },
          { id: '2', position: { x: 200, y: 0 }, data: { label: 'B' }, measured: { width: 100, height: 40 } },
        ],
        edges: [{ id: 'e1-2', source: '1', target: '2' }],
        onselectionchange: onSelectionChange,
      },
      onSelectionHook: hookSelection,
      onReady: (h) => {
        handle = h;
      },
    });

    const node1 = target.querySelector('.wasm-flow__node[data-id="1"]') as HTMLElement;
    const node2 = target.querySelector('.wasm-flow__node[data-id="2"]') as HTMLElement;
    const edge1 = target.querySelector('.wasm-flow__edge[data-id="e1-2"]') as SVGGElement;

    node1.click();
    flushSync();
    expect(handle.flow.getNode('1')?.selected).toBe(true);
    expect(handle.flow.getNode('2')?.selected).toBeFalsy();
    expect(onSelectionChange).toHaveBeenCalled();
    expect(hookSelection).toHaveBeenCalled();

    // Multi-select with Control (non-Mac jsdom default)
    dispatchKey(window, 'keydown', { key: 'Control', ctrlKey: true });
    node2.click();
    flushSync();
    dispatchKey(window, 'keyup', { key: 'Control' });

    expect(handle.flow.getNode('1')?.selected).toBe(true);
    expect(handle.flow.getNode('2')?.selected).toBe(true);
    expect(handle.store.nodesSelectionActive).toBe(true);
    expect(target.querySelector('.wasm-flow__nodesselection-rect')).not.toBeNull();

    // Single-clicking edge clears node selection
    edge1.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
    flushSync();
    expect(handle.flow.getEdge('e1-2')?.selected).toBe(true);
    expect(handle.flow.getNode('1')?.selected).toBe(false);
    expect(handle.flow.getNode('2')?.selected).toBe(false);
  });

  it('performs box selection with selectionOnDrag in SelectionMode.Full vs SelectionMode.Partial', () => {
    const onSelectionStart = vi.fn();
    const onSelectionEnd = vi.fn();
    let handle!: FlowHarnessHandle;

    const nodes: Node[] = [
      { id: '1', position: { x: 20, y: 20 }, data: { label: 'Inside' }, measured: { width: 60, height: 40 } },
      { id: '2', position: { x: 100, y: 20 }, data: { label: 'Partial' }, measured: { width: 100, height: 40 } },
      { id: '3', position: { x: 400, y: 300 }, data: { label: 'Outside' }, measured: { width: 80, height: 40 } },
    ];

    const { target } = mountFixture(FlowHarness, {
      flowProps: {
        width: 800,
        height: 600,
        nodes,
        edges: [],
        panOnDrag: false,
        selectionOnDrag: true,
        selectionMode: SelectionMode.Full,
        onselectionstart: onSelectionStart,
        onselectionend: onSelectionEnd,
      },
      onReady: (h) => {
        handle = h;
      },
    });

    mockFlowLayout(target);
    handle.store.updateNodeMeasurements([
      { id: '1', width: 60, height: 40, handleBounds: { source: [], target: [] }, force: true },
      { id: '2', width: 100, height: 40, handleBounds: { source: [], target: [] }, force: true },
      { id: '3', width: 80, height: 40, handleBounds: { source: [], target: [] }, force: true },
    ]);
    flushSync();
    const pane = target.querySelector('.wasm-flow__pane') as HTMLElement;

    dispatchPointer(pane, 'pointerdown', { clientX: 0, clientY: 0 });
    dispatchPointer(document, 'pointermove', { clientX: 150, clientY: 100 });
    expect(target.querySelector('.wasm-flow__selection')).not.toBeNull();
    dispatchPointer(document, 'pointerup', { clientX: 150, clientY: 100 });

    expect(onSelectionStart).toHaveBeenCalledTimes(1);
    expect(onSelectionEnd).toHaveBeenCalledTimes(1);
    expect(handle.flow.getNode('1')?.selected).toBe(true);
    expect(handle.flow.getNode('2')?.selected).toBeFalsy();
    expect(handle.flow.getNode('3')?.selected).toBeFalsy();

    // Now test Partial mode
    cleanupMounted();
    let handle2!: FlowHarnessHandle;
    const { target: t2 } = mountFixture(FlowHarness, {
      flowProps: {
        width: 800,
        height: 600,
        nodes,
        edges: [],
        panOnDrag: false,
        selectionOnDrag: true,
        selectionMode: SelectionMode.Partial,
      },
      onReady: (h) => {
        handle2 = h;
      },
    });

    mockFlowLayout(t2);
    handle2.store.updateNodeMeasurements([
      { id: '1', width: 60, height: 40, handleBounds: { source: [], target: [] }, force: true },
      { id: '2', width: 100, height: 40, handleBounds: { source: [], target: [] }, force: true },
      { id: '3', width: 80, height: 40, handleBounds: { source: [], target: [] }, force: true },
    ]);
    flushSync();
    const pane2 = t2.querySelector('.wasm-flow__pane') as HTMLElement;
    dispatchPointer(pane2, 'pointerdown', { clientX: 0, clientY: 0 });
    dispatchPointer(document, 'pointermove', { clientX: 150, clientY: 100 });
    dispatchPointer(document, 'pointerup', { clientX: 150, clientY: 100 });

    expect(handle2.flow.getNode('1')?.selected).toBe(true);
    expect(handle2.flow.getNode('2')?.selected).toBe(true);
    expect(handle2.flow.getNode('3')?.selected).toBeFalsy();
  });

  it('activates box selection while holding Shift selectionKey even with panOnDrag={true}', () => {
    let handle!: FlowHarnessHandle;
    const { target } = mountFixture(FlowHarness, {
      flowProps: {
        width: 800,
        height: 600,
        panOnDrag: true,
        nodes: [{ id: '1', position: { x: 20, y: 20 }, data: { label: 'N1' }, measured: { width: 60, height: 40 } }],
        edges: [],
      },
      onReady: (h) => {
        handle = h;
      },
    });

    mockFlowLayout(target);
    handle.store.updateNodeMeasurements([
      { id: '1', width: 60, height: 40, handleBounds: { source: [], target: [] }, force: true },
    ]);
    flushSync();
    const pane = target.querySelector('.wasm-flow__pane') as HTMLElement;

    dispatchKey(window, 'keydown', { key: 'Shift', shiftKey: true });
    dispatchPointer(pane, 'pointerdown', { clientX: 0, clientY: 0, shiftKey: true });
    dispatchPointer(document, 'pointermove', { clientX: 120, clientY: 100, shiftKey: true });
    expect(target.querySelector('.wasm-flow__selection')).not.toBeNull();
    dispatchPointer(document, 'pointerup', { clientX: 120, clientY: 100 });
    dispatchKey(window, 'keyup', { key: 'Shift' });

    expect(handle.flow.getNode('1')?.selected).toBe(true);
  });

  it('clears selected elements and active connection on Escape', () => {
    let handle!: FlowHarnessHandle;
    mountFixture(FlowHarness, {
      flowProps: {
        width: 800,
        height: 600,
        nodes: [{ id: '1', position: { x: 0, y: 0 }, selected: true, data: { label: 'A' }, measured: { width: 100, height: 40 } }],
        edges: [{ id: 'e1', source: '1', target: '1', selected: true }],
      },
      onReady: (h) => {
        handle = h;
      },
    });

    const node1 = handle.store.nodeLookup.get('1')!;
    handle.store.updateConnection({
      inProgress: true,
      isValid: true,
      from: { x: 0, y: 0 },
      fromHandle: { id: null, nodeId: '1', x: 0, y: 0, width: 6, height: 6, position: 'bottom' as never, type: 'source' },
      fromPosition: 'bottom' as never,
      fromNode: node1,
      to: { x: 50, y: 50 },
      toHandle: null,
      toPosition: 'top' as never,
      toNode: null,
      pointer: { x: 50, y: 50 },
    });
    flushSync();

    dispatchKey(window, 'keydown', { key: 'Escape' });
    expect(handle.flow.getNode('1')?.selected).toBe(false);
    expect(handle.flow.getEdge('e1')?.selected).toBe(false);
    expect(handle.store.connection.inProgress).toBe(false);
  });

  it('handles Backspace/Delete with onbeforedelete cancel, subset, allow, and deletable: false', async () => {
    const onDelete = vi.fn();
    let mode: 'cancel' | 'subset' | 'allow' = 'cancel';
    const onBeforeDelete = vi.fn(async ({ nodes, edges }: { nodes: Node[]; edges: Edge[] }) => {
      if (mode === 'cancel') return false;
      if (mode === 'subset') return { nodes: nodes.filter((n) => n.id === '1'), edges: [] };
      return { nodes, edges };
    });
    let handle!: FlowHarnessHandle;

    mountFixture(FlowHarness, {
      flowProps: {
        width: 800,
        height: 600,
        deleteKey: ['Backspace', 'Delete'],
        nodes: [
          { id: '1', position: { x: 0, y: 0 }, selected: true, data: { label: 'N1' }, measured: { width: 100, height: 40 } },
          { id: '2', position: { x: 150, y: 0 }, selected: true, data: { label: 'N2' }, measured: { width: 100, height: 40 } },
          { id: '3', position: { x: 300, y: 0 }, selected: true, deletable: false, data: { label: 'Protected' }, measured: { width: 100, height: 40 } },
        ],
        edges: [{ id: 'e2-3', source: '2', target: '3', selected: true }],
        onbeforedelete: onBeforeDelete,
        ondelete: onDelete,
      },
      onReady: (h) => {
        handle = h;
      },
    });

    // 1. Cancel
    dispatchKey(window, 'keydown', { key: 'Backspace' });
    await Promise.resolve();
    await Promise.resolve();
    flushSync();
    expect(handle.nodes.current).toHaveLength(3);
    expect(onDelete).not.toHaveBeenCalled();

    // 2. Subset (only delete node 1)
    mode = 'subset';
    dispatchKey(window, 'keydown', { key: 'Delete' });
    await Promise.resolve();
    await Promise.resolve();
    flushSync();
    expect(handle.nodes.current.map((n) => n.id)).toEqual(['2', '3']);
    expect(handle.edges.current).toHaveLength(1);
    expect(onDelete).toHaveBeenCalledTimes(1);

    // 3. Allow remaining deletable (node 2 + edge e2-3; node 3 stays because deletable: false)
    mode = 'allow';
    dispatchKey(window, 'keydown', { key: 'Backspace' });
    await Promise.resolve();
    await Promise.resolve();
    flushSync();
    expect(handle.nodes.current.map((n) => n.id)).toEqual(['3']);
    expect(handle.edges.current).toHaveLength(0);
    expect(onDelete).toHaveBeenCalledTimes(2);
  });

  it('ignores deleteKey when typing inside an input element', async () => {
    const onDelete = vi.fn();
    let handle!: FlowHarnessHandle;
    mountFixture(FlowHarness, {
      flowProps: {
        width: 800,
        height: 600,
        nodes: [{ id: '1', position: { x: 0, y: 0 }, selected: true, data: { label: 'Safe' } }],
        edges: [],
        ondelete: onDelete,
      },
      onReady: (h) => {
        handle = h;
      },
    });

    const input = document.createElement('input');
    document.body.appendChild(input);
    dispatchKey(input, 'keydown', { key: 'Backspace' });
    await Promise.resolve();
    flushSync();

    expect(onDelete).not.toHaveBeenCalled();
    expect(handle.nodes.current).toHaveLength(1);
  });

  it('moves selected node with arrow keys (4x with Shift) and updates ariaLiveMessage', () => {
    let handle!: FlowHarnessHandle;
    const { target } = mountFixture(FlowHarness, {
      flowProps: {
        width: 800,
        height: 600,
        nodes: [{ id: '1', position: { x: 10, y: 20 }, selected: true, data: { label: 'MoveKey' }, measured: { width: 100, height: 40 } }],
        edges: [],
      },
      onReady: (h) => {
        handle = h;
      },
    });

    const nodeEl = target.querySelector('.wasm-flow__node[data-id="1"]') as HTMLElement;
    dispatchKey(nodeEl, 'keydown', { key: 'ArrowRight' });
    expect(handle.flow.getNode('1')?.position).toEqual({ x: 11, y: 20 });
    expect(handle.store.ariaLiveMessage.length).toBeGreaterThan(0);

    dispatchKey(nodeEl, 'keydown', { key: 'ArrowDown', shiftKey: true });
    expect(handle.flow.getNode('1')?.position).toEqual({ x: 11, y: 24 });

    dispatchKey(nodeEl, 'keydown', { key: 'ArrowLeft', shiftKey: true });
    dispatchKey(nodeEl, 'keydown', { key: 'ArrowUp' });
    expect(handle.flow.getNode('1')?.position).toEqual({ x: 7, y: 23 });
  });

  it('disables arrow-key movement, Enter selection, and aria-describedby when disableKeyboardA11y is true', () => {
    let handle!: FlowHarnessHandle;
    const { target } = mountFixture(FlowHarness, {
      flowProps: {
        width: 800,
        height: 600,
        disableKeyboardA11y: true,
        nodes: [
          { id: '1', position: { x: 10, y: 20 }, selected: true, data: { label: 'A' }, measured: { width: 100, height: 40 } },
          { id: '2', position: { x: 200, y: 20 }, selected: false, data: { label: 'B' }, measured: { width: 100, height: 40 } },
        ],
        edges: [],
      },
      onReady: (h) => {
        handle = h;
      },
    });

    const node1 = target.querySelector('.wasm-flow__node[data-id="1"]') as HTMLElement;
    const node2 = target.querySelector('.wasm-flow__node[data-id="2"]') as HTMLElement;

    expect(node1.getAttribute('aria-describedby')).toBeNull();
    dispatchKey(node1, 'keydown', { key: 'ArrowRight', shiftKey: true });
    expect(handle.flow.getNode('1')?.position).toEqual({ x: 10, y: 20 });

    dispatchKey(node2, 'keydown', { key: 'Enter' });
    expect(handle.flow.getNode('2')?.selected).toBeFalsy();
  });
});
