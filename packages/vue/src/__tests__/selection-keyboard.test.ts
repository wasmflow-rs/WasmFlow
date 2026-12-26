// @vitest-environment jsdom
import { defineComponent, h, nextTick } from 'vue';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { SelectionMode, useKeyPress, type Edge, type Node } from '../index';
import { dispatchMouse, dispatchPointer, dispatchWheel, ensureWasm, mountComponent, mountFlow } from './helpers';

beforeAll(() => {
  ensureWasm();
});

const nodes: Node[] = [
  { id: '1', position: { x: 50, y: 50 }, data: { label: 'A' }, measured: { width: 100, height: 100 } },
  { id: '2', position: { x: 200, y: 50 }, data: { label: 'B' }, measured: { width: 100, height: 100 } },
  { id: '3', position: { x: 400, y: 300 }, data: { label: 'C' }, measured: { width: 100, height: 100 } },
];

const edges: Edge[] = [
  { id: 'e1-2', source: '1', target: '2' },
  { id: 'e2-3', source: '2', target: '3' },
];

describe('@wasmflow-rs/vue selection & keyboard a11y', () => {
  it('supports single selection, multi-selection toggle, and deduplicated selectionChange', async () => {
    const onSelectionChange = vi.fn();
    const flow = await mountFlow({
      nodes,
      edges,
      multiSelectionKeyCode: 'Shift',
      onSelectionChange,
    });

    const n1 = flow.container.querySelector('.wasm-flow__node[data-id="1"]') as HTMLElement;
    const n2 = flow.container.querySelector('.wasm-flow__node[data-id="2"]') as HTMLElement;

    dispatchMouse(n1, 'click');
    await nextTick();
    expect(flow.instance.getSelectedNodes.value.map((n) => n.id)).toEqual(['1']);
    expect(onSelectionChange).toHaveBeenCalledTimes(1);

    // Repeating same selection does not emit duplicate selectionChange
    flow.instance.addSelectedNodes(['1']);
    expect(onSelectionChange).toHaveBeenCalledTimes(1);

    // Multi-select node 2 while holding Shift
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Shift', code: 'ShiftLeft', shiftKey: true }));
    await nextTick();
    dispatchMouse(n2, 'click');
    await nextTick();
    expect(flow.instance.getSelectedNodes.value.map((n) => n.id)).toEqual(['1', '2']);

    // Clicking selected node 1 while holding Shift toggles it off
    dispatchMouse(n1, 'click');
    await nextTick();
    expect(flow.instance.getSelectedNodes.value.map((n) => n.id)).toEqual(['2']);
    document.dispatchEvent(new KeyboardEvent('keyup', { key: 'Shift', code: 'ShiftLeft' }));
    await nextTick();

    // Clicking pane clears selection
    const pane = flow.container.querySelector('.wasm-flow__pane') as HTMLElement;
    dispatchMouse(pane, 'click');
    await nextTick();
    expect(flow.instance.getSelectedNodes.value).toHaveLength(0);
    flow.unmount();
  });

  it('performs box selection with SelectionMode.Partial vs SelectionMode.Full', async () => {
    const onStart = vi.fn();
    const onEnd = vi.fn();

    // Rect (0, 0) -> (250, 200): fully encloses node 1 (50..150), partially overlaps node 2 (200..300)
    const partialFlow = await mountFlow({
      nodes,
      edges,
      selectionOnDrag: true,
      selectionMode: SelectionMode.Partial,
      onSelectionStart: onStart,
      onSelectionEnd: onEnd,
    });
    const paneP = partialFlow.container.querySelector('.wasm-flow__pane') as HTMLElement;
    dispatchPointer(paneP, 'pointerdown', { clientX: 0, clientY: 0 });
    dispatchPointer(document, 'pointermove', { clientX: 250, clientY: 200 });
    await nextTick();
    expect(partialFlow.container.querySelector('.wasm-flow__selection')).not.toBeNull();
    dispatchPointer(document, 'pointerup', { clientX: 250, clientY: 200, buttons: 0 });
    await nextTick();

    expect(onStart).toHaveBeenCalledTimes(1);
    expect(onEnd).toHaveBeenCalledTimes(1);
    expect(partialFlow.instance.getSelectedNodes.value.map((n) => n.id)).toEqual(['1', '2']);
    expect(partialFlow.instance.getSelectedEdges.value.map((e) => e.id)).toEqual(['e1-2']);
    expect(partialFlow.container.querySelector('.wasm-flow__selection')).toBeNull();
    expect(partialFlow.container.querySelector('.wasm-flow__nodesselection')).not.toBeNull();
    partialFlow.unmount();

    const fullFlow = await mountFlow({
      nodes,
      edges,
      selectionOnDrag: true,
      selectionMode: SelectionMode.Full,
    });
    const paneF = fullFlow.container.querySelector('.wasm-flow__pane') as HTMLElement;
    dispatchPointer(paneF, 'pointerdown', { clientX: 0, clientY: 0 });
    dispatchPointer(document, 'pointermove', { clientX: 250, clientY: 200 });
    dispatchPointer(document, 'pointerup', { clientX: 250, clientY: 200, buttons: 0 });
    await nextTick();

    expect(fullFlow.instance.getSelectedNodes.value.map((n) => n.id)).toEqual(['1']);
    expect(fullFlow.instance.getSelectedEdges.value).toHaveLength(0);
    fullFlow.unmount();
  });

  it('activates box selection with selectionKeyCode and respects elementsSelectable=false', async () => {
    const flow = await mountFlow({
      nodes,
      selectionOnDrag: false,
      selectionKeyCode: 'Shift',
    });
    const pane = flow.container.querySelector('.wasm-flow__pane') as HTMLElement;

    // Without Shift held, drag on pane pans the viewport instead of starting user selection
    dispatchPointer(pane, 'pointerdown', { clientX: 0, clientY: 0 });
    dispatchPointer(document, 'pointermove', { clientX: 250, clientY: 200 });
    await nextTick();
    expect(flow.container.querySelector('.wasm-flow__selection')).toBeNull();
    dispatchPointer(document, 'pointerup', { clientX: 250, clientY: 200, buttons: 0 });
    expect(flow.instance.getViewport()).toEqual({ x: 250, y: 200, zoom: 1 });

    // Reset viewport, hold Shift, and drag to box-select (and verify viewport stays put)
    flow.instance.syncViewport({ x: 0, y: 0, zoom: 1 });
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Shift', code: 'ShiftLeft', shiftKey: true }));
    await nextTick();
    dispatchPointer(pane, 'pointerdown', { clientX: 0, clientY: 0, shiftKey: true });
    dispatchPointer(document, 'pointermove', { clientX: 250, clientY: 200, shiftKey: true });
    await nextTick();
    expect(flow.container.querySelector('.wasm-flow__selection')).not.toBeNull();
    dispatchPointer(document, 'pointerup', { clientX: 250, clientY: 200, buttons: 0 });
    await nextTick();
    expect(flow.instance.getViewport()).toEqual({ x: 0, y: 0, zoom: 1 });
    expect(flow.instance.getSelectedNodes.value.length).toBeGreaterThan(0);
    document.dispatchEvent(new KeyboardEvent('keyup', { key: 'Shift', code: 'ShiftLeft' }));
    flow.unmount();

    const blocked = await mountFlow({
      nodes,
      selectionOnDrag: true,
      elementsSelectable: false,
    });
    const bPane = blocked.container.querySelector('.wasm-flow__pane') as HTMLElement;
    dispatchPointer(bPane, 'pointerdown', { clientX: 0, clientY: 0 });
    dispatchPointer(document, 'pointermove', { clientX: 500, clientY: 500 });
    dispatchPointer(document, 'pointerup', { clientX: 500, clientY: 500, buttons: 0 });
    await nextTick();
    expect(blocked.instance.getSelectedNodes.value).toHaveLength(0);
    blocked.unmount();
  });

  it('deletes selected elements via Delete/Backspace with onBeforeDelete cancel, subset, and allow', async () => {
    const onBeforeDelete = vi
      .fn()
      .mockResolvedValueOnce(false)
      .mockResolvedValueOnce({ nodes: [], edges: [edges[0]] })
      .mockResolvedValueOnce(true);
    const onNodesDelete = vi.fn();
    const onEdgesDelete = vi.fn();
    const onDelete = vi.fn();

    const flow = await mountFlow({
      nodes,
      edges,
      deleteKeyCode: ['Backspace', 'Delete'],
      onBeforeDelete,
      onNodesDelete,
      onEdgesDelete,
      onDelete,
    });

    flow.instance.addSelectedNodes(['1']);
    await nextTick();

    // 1. Cancelled
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Delete', code: 'Delete' }));
    document.dispatchEvent(new KeyboardEvent('keyup', { key: 'Delete', code: 'Delete' }));
    await new Promise((r) => setTimeout(r, 10));
    expect(flow.instance.nodes.value).toHaveLength(3);
    expect(onDelete).not.toHaveBeenCalled();

    // 2. Subset (edge only)
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Backspace', code: 'Backspace' }));
    document.dispatchEvent(new KeyboardEvent('keyup', { key: 'Backspace', code: 'Backspace' }));
    await new Promise((r) => setTimeout(r, 10));
    expect(flow.instance.nodes.value).toHaveLength(3);
    expect(flow.instance.edges.value).toHaveLength(1);
    expect(onEdgesDelete).toHaveBeenCalledTimes(1);
    expect(onNodesDelete).not.toHaveBeenCalled();

    // 3. Allowed (node 1)
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Delete', code: 'Delete' }));
    document.dispatchEvent(new KeyboardEvent('keyup', { key: 'Delete', code: 'Delete' }));
    await new Promise((r) => setTimeout(r, 10));
    expect(flow.instance.nodes.value).toHaveLength(2);
    expect(onNodesDelete).toHaveBeenCalledTimes(1);
    expect(onDelete).toHaveBeenCalledTimes(2);
    flow.unmount();
  });

  it('moves selected nodes with arrow keys, selects with Enter, deselects with Escape, and honors disableKeyboardA11y', async () => {
    const flow = await mountFlow({ nodes });
    const n1 = flow.container.querySelector('.wasm-flow__node[data-id="1"]') as HTMLElement;

    n1.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    await nextTick();
    expect(flow.instance.getNode('1')?.selected).toBe(true);

    n1.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    n1.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', shiftKey: true, bubbles: true }));
    await nextTick();
    expect(flow.instance.getNode('1')?.position).toEqual({ x: 51, y: 60 });
    expect(flow.store.ariaLiveMessage.length).toBeGreaterThan(0);

    n1.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    await nextTick();
    expect(flow.instance.getNode('1')?.selected).toBe(false);
    flow.unmount();

    const a11yOff = await mountFlow({ nodes, disableKeyboardA11y: true });
    a11yOff.instance.addSelectedNodes(['1']);
    await nextTick();
    const offEl = a11yOff.container.querySelector('.wasm-flow__node[data-id="1"]') as HTMLElement;
    offEl.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    await nextTick();
    expect(a11yOff.instance.getNode('1')?.position).toEqual({ x: 50, y: 50 });
    a11yOff.unmount();
  });

  it('handles useKeyPress combos, predicates, input suppression, and stale modifier release', async () => {
    let combo: any;
    let predicate: any;
    let modInInput: any;
    let plainKey: any;

    const Comp = defineComponent({
      setup() {
        combo = useKeyPress('Control+Shift+k');
        predicate = useKeyPress((e) => e.key === 'x');
        modInInput = useKeyPress('Meta+z', { actInsideInputWithModifier: false });
        plainKey = useKeyPress('d');
        return () => h('input', { class: 'txt' });
      },
    });
    const m = await mountComponent(Comp);
    const input = m.container.querySelector('input.txt') as HTMLInputElement;

    // Plain key ignored inside input
    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'd', code: 'KeyD', bubbles: true }));
    await nextTick();
    expect(plainKey.value).toBe(false);

    // Modifier combo ignored inside input when actInsideInputWithModifier=false
    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Meta', code: 'MetaLeft', metaKey: true, bubbles: true }));
    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'z', code: 'KeyZ', metaKey: true, bubbles: true }));
    await nextTick();
    expect(modInInput.value).toBe(false);

    // 3-key combo
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Control', code: 'ControlLeft', ctrlKey: true }));
    document.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'Shift', code: 'ShiftLeft', ctrlKey: true, shiftKey: true }),
    );
    document.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'k', code: 'KeyK', ctrlKey: true, shiftKey: true }),
    );
    await nextTick();
    expect(combo.value).toBe(true);

    // Stale modifier release via wheel event without ctrlKey/shiftKey
    dispatchWheel(window, { ctrlKey: false, shiftKey: false, metaKey: false, altKey: false });
    await nextTick();
    expect(combo.value).toBe(false);

    // Function predicate + contextmenu reset
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'x', code: 'KeyX' }));
    await nextTick();
    expect(predicate.value).toBe(true);
    window.dispatchEvent(new Event('contextmenu'));
    await nextTick();
    expect(predicate.value).toBe(false);
    m.unmount();
  });
});
