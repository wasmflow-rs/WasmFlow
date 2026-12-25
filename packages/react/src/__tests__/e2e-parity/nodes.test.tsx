// @vitest-environment jsdom
import { act, cleanup, fireEvent, render } from '@testing-library/react';
import { afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { Handle, Position, WasmFlow, type Edge, type Node } from '../../index';
import {
  createTouchEvent,
  dispatchKeyDown,
  dispatchKeyUp,
  dispatchPointer,
  ensureWasmInit,
  flushFrames,
  getCenter,
  installBrowserMocks,
  makeEdge,
  makeNode,
  parseTransform,
  pointerClick,
  pointerDrag,
  pressKey,
  type BrowserMockHandle,
} from './helpers';

let mocks: BrowserMockHandle;
beforeAll(ensureWasmInit);
beforeEach(() => {
  mocks = installBrowserMocks({ paneWidth: 800, paneHeight: 600 });
});
afterEach(() => {
  cleanup();
  mocks.restore();
});

const DragHandleNode = () => (
  <div>
    <span>Body</span>
    <span className="custom-drag-handle">Grip</span>
    <Handle type="source" position={Position.Bottom} />
  </div>
);

function renderNodesFixture() {
  const nodes: Node[] = [
    makeNode('Node-1', 150, 50, {
      className: 'playwright-test-class-123',
      style: { backgroundColor: 'rgb(255, 0, 0)' },
    }),
    makeNode('Node-2', 50, 150),
    makeNode('Node-3', 250, 150),
    makeNode('Node-4', 150, 250),
    makeNode('notSelectable', 450, 50, { selectable: false }),
    makeNode('notDraggable', 450, 150, { draggable: false }),
    makeNode('notDeletable', 450, 250, { deletable: false }),
    makeNode('notConnectable', 450, 350, { connectable: false }),
    makeNode('drag-handle', 450, 450, { type: 'dragHandle', dragHandle: '.custom-drag-handle' }),
    makeNode('hidden', 650, 50, { hidden: true }),
  ];
  const edges: Edge[] = [makeEdge('e1', 'Node-1', 'Node-2'), makeEdge('e2', 'Node-1', 'Node-3')];

  return render(
    <WasmFlow
      defaultNodes={nodes}
      defaultEdges={edges}
      nodeTypes={{ dragHandle: DragHandleNode }}
      deleteKeyCode="d"
    />,
  );
}

describe('e2e parity: nodes', () => {
  describe('selection', () => {
    it('selects a node by click', () => {
      const { container } = renderNodesFixture();
      const node = container.querySelector('.wasm-flow__node')!;
      pointerClick(node);
      expect(node.className).toMatch(/\bselected\b/);
    });

    it('selects multiple nodes with shift drag', () => {
      const { container } = renderNodesFixture();
      const pane = container.querySelector('.wasm-flow__pane')!;

      dispatchKeyDown(window, 'Shift', 'ShiftLeft', { shiftKey: true });
      pointerDrag(pane, { x: 10, y: 20 }, { x: 420, y: 220 }, { steps: 4, release: false, modifiers: { shiftKey: true } });
      expect(container.querySelector('.wasm-flow__selection')).toBeTruthy();
      act(() => {
        dispatchPointer(document, 'pointerup', { clientX: 430, clientY: 240, buttons: 0 });
      });
      dispatchKeyUp(window, 'Shift', 'ShiftLeft');

      expect(container.querySelector('.wasm-flow__node[data-id="Node-1"]')?.className).toMatch(/\bselected\b/);
      expect(container.querySelector('.wasm-flow__node[data-id="Node-2"]')?.className).toMatch(/\bselected\b/);
      expect(container.querySelector('.wasm-flow__node[data-id="Node-3"]')?.className).toMatch(/\bselected\b/);
      expect(container.querySelector('.wasm-flow__nodesselection')).toBeTruthy();
    });

    it('pans from a multi-selection rectangle with the middle mouse button', () => {
      const { container } = renderNodesFixture();
      const pane = container.querySelector('.wasm-flow__pane')!;
      const viewport = container.querySelector('.wasm-flow__viewport')!;

      dispatchKeyDown(window, 'Shift', 'ShiftLeft', { shiftKey: true });
      pointerDrag(pane, { x: 10, y: 20 }, { x: 420, y: 220 }, { steps: 4, modifiers: { shiftKey: true } });
      dispatchKeyUp(window, 'Shift', 'ShiftLeft');

      const selection = container.querySelector('.wasm-flow__nodesselection-rect')!;
      expect(selection).toBeTruthy();
      const before = parseTransform(viewport);

      pointerDrag(selection, getCenter(selection), { x: 100, y: 100 }, { button: 1, steps: 4 });
      const after = parseTransform(viewport);

      expect(after.translateX).not.toBe(before.translateX);
      expect(after.translateY).not.toBe(before.translateY);
    });

    it('selectable=false prevents selection', () => {
      const { container } = renderNodesFixture();
      const node = container.querySelector('.wasm-flow__node[data-id="notSelectable"]')!;
      pointerClick(node);
      expect(node.className).not.toMatch(/\bselected\b/);
    });
  });

  describe('dragging', () => {
    it('drags a node', () => {
      const { container } = renderNodesFixture();
      const node = container.querySelector('.wasm-flow__node[data-id="Node-1"]') as HTMLElement;
      const before = node.style.transform;
      pointerDrag(node, getCenter(node), { x: 150, y: 120 }, { steps: 4 });
      expect(node.style.transform).not.toBe(before);
    });

    it('stops auto-panning when the dragged node is deleted', async () => {
      const { container } = render(
        <WasmFlow
          defaultNodes={[makeNode('dragged', 100, 100), makeNode('remaining', 350, 250)]}
          defaultEdges={[]}
        />,
      );
      const node = container.querySelector('.wasm-flow__node[data-id="dragged"]')!;
      const viewport = container.querySelector('.wasm-flow__viewport')!;

      pointerClick(node);
      expect(node.className).toMatch(/\bselected\b/);

      const start = getCenter(node);
      pointerDrag(node, start, { x: 796 - start.x, y: 300 - start.y }, { steps: 4, release: false });
      await flushFrames(4, 30);

      pressKey(window, 'Backspace', 'Backspace');
      expect(container.querySelector('.wasm-flow__node[data-id="dragged"]')).toBeNull();

      await flushFrames(2, 20);
      const afterDelete = parseTransform(viewport);
      await flushFrames(6, 40);
      expect(parseTransform(viewport)).toEqual(afterDelete);

      act(() => {
        dispatchPointer(document, 'pointermove', { clientX: 796, clientY: 301, buttons: 1 });
        dispatchPointer(document, 'pointerup', { clientX: 796, clientY: 301, buttons: 0 });
      });
      await flushFrames(6, 40);
      expect(parseTransform(viewport)).toEqual(afterDelete);
    });

    it('dragging one node of a selection moves the whole selection', () => {
      const { container } = renderNodesFixture();
      const pane = container.querySelector('.wasm-flow__pane')!;

      dispatchKeyDown(window, 'Shift', 'ShiftLeft', { shiftKey: true });
      pointerDrag(pane, { x: 10, y: 20 }, { x: 420, y: 220 }, { steps: 4, modifiers: { shiftKey: true } });
      dispatchKeyUp(window, 'Shift', 'ShiftLeft');

      const n1 = container.querySelector('.wasm-flow__node[data-id="Node-1"]') as HTMLElement;
      const n2 = container.querySelector('.wasm-flow__node[data-id="Node-2"]') as HTMLElement;
      expect(n1.className).toMatch(/\bselected\b/);
      expect(n2.className).toMatch(/\bselected\b/);

      const nodesBefore = Array.from(container.querySelectorAll('.wasm-flow__node')).map(
        (el) => (el as HTMLElement).style.transform,
      );

      pointerDrag(n1, getCenter(n1), { x: 80, y: 60 }, { steps: 5 });

      const nodesAfter = Array.from(container.querySelectorAll('.wasm-flow__node')).map(
        (el) => (el as HTMLElement).style.transform,
      );
      const moved = nodesBefore.filter((t, i) => t !== nodesAfter[i]);
      expect(moved.length).toBeGreaterThan(1);
    });

    it('drags a node with a touch gesture', () => {
      const { container } = renderNodesFixture();
      const node = container.querySelector('.wasm-flow__node[data-id="Node-1"]') as HTMLElement;
      const before = node.style.transform;
      const start = getCenter(node);

      act(() => {
        node.dispatchEvent(createTouchEvent('touchstart', node, [{ x: start.x, y: start.y, id: 1 }]));
        dispatchPointer(node, 'pointerdown', {
          clientX: start.x,
          clientY: start.y,
          pointerId: 1,
          pointerType: 'touch',
          buttons: 1,
        });
        for (let step = 1; step <= 6; step++) {
          const px = start.x + step * 12;
          const py = start.y + step * 8;
          document.dispatchEvent(createTouchEvent('touchmove', document, [{ x: px, y: py, id: 1 }]));
          dispatchPointer(document, 'pointermove', {
            clientX: px,
            clientY: py,
            pointerId: 1,
            pointerType: 'touch',
            buttons: 1,
          });
        }
        document.dispatchEvent(
          createTouchEvent('touchend', document, [{ x: start.x + 72, y: start.y + 48, id: 1 }]),
        );
        dispatchPointer(document, 'pointerup', {
          clientX: start.x + 72,
          clientY: start.y + 48,
          pointerId: 1,
          pointerType: 'touch',
          buttons: 0,
        });
      });

      expect(node.style.transform).not.toBe(before);
    });

    it('draggable=false prevents dragging', () => {
      const { container } = renderNodesFixture();
      const node = container.querySelector('.wasm-flow__node[data-id="notDraggable"]') as HTMLElement;
      const before = node.style.transform;
      pointerDrag(node, getCenter(node), { x: 100, y: 100 }, { steps: 4 });
      expect(node.style.transform).toBe(before);
    });

    it('custom drag handle works', () => {
      const { container } = renderNodesFixture();
      const node = container.querySelector('.wasm-flow__node[data-id="drag-handle"]') as HTMLElement;
      const handle = node.querySelector('.custom-drag-handle')!;
      const before = node.style.transform;

      const nb = node.getBoundingClientRect();
      pointerDrag(node, { x: nb.x + 5, y: nb.y + 5 }, { x: 80, y: 80 }, { steps: 4 });
      expect(node.style.transform).toBe(before);

      pointerDrag(handle, getCenter(handle), { x: 80, y: 80 }, { steps: 4 });
      expect(node.style.transform).not.toBe(before);
    });
  });

  describe('keyboard', () => {
    it('moving a selected node with arrow keys announces its new position', () => {
      const { container } = render(
        <WasmFlow defaultNodes={[makeNode('Node-1', 0, 0)]} defaultEdges={[]} />,
      );
      const node = container.querySelector('.wasm-flow__node[data-id="Node-1"]') as HTMLElement;
      const liveRegion = container.querySelector('[id^="wasm-flow__aria-live"]')!;

      node.focus();
      fireEvent.keyDown(node, { key: 'Enter' });
      expect(node.className).toMatch(/\bselected\b/);

      fireEvent.keyDown(node, { key: 'ArrowRight' });
      expect(liveRegion.textContent).toBe('Moved selected node right. New position, x: 5, y: 0');

      fireEvent.keyDown(node, { key: 'ArrowDown' });
      expect(liveRegion.textContent).toBe('Moved selected node down. New position, x: 5, y: 5');
    });
  });

  describe('deleting', () => {
    it('deletes a node and its edges', () => {
      const { container } = renderNodesFixture();
      const node = container.querySelector('.wasm-flow__node[data-id="Node-1"]')!;
      pointerClick(node);
      pressKey(window, 'd', 'KeyD');
      expect(container.querySelector('.wasm-flow__node[data-id="Node-1"]')).toBeNull();
      expect(container.querySelectorAll('.wasm-flow__edge')).toHaveLength(0);
    });

    it('deletable=false prevents deletion', () => {
      const { container } = renderNodesFixture();
      const node = container.querySelector('.wasm-flow__node[data-id="notDeletable"]')!;
      pointerClick(node);
      pressKey(window, 'd', 'KeyD');
      expect(container.querySelector('.wasm-flow__node[data-id="notDeletable"]')).toBeTruthy();
    });
  });

  describe('connecting', () => {
    it('connects two nodes', () => {
      const { container } = renderNodesFixture();
      const source = container.querySelector('.wasm-flow__handle.source[data-nodeid="Node-1"]')!;
      const target = container.querySelector('.wasm-flow__handle.target[data-nodeid="Node-4"]')!;
      const sc = getCenter(source);
      const tc = getCenter(target);

      expect(container.querySelectorAll('.wasm-flow__edge')).toHaveLength(2);
      pointerDrag(source, sc, { x: tc.x - sc.x, y: tc.y - sc.y }, { steps: 4, release: false });
      expect(container.querySelector('.wasm-flow__connectionline')).toBeTruthy();
      act(() => {
        dispatchPointer(document, 'pointerup', { clientX: tc.x, clientY: tc.y, buttons: 0 });
      });

      expect(container.querySelector('.wasm-flow__connectionline')).toBeNull();
      expect(container.querySelector('[data-id="xy-edge__Node-1-Node-4"]')).toBeTruthy();
      expect(container.querySelectorAll('.wasm-flow__edge')).toHaveLength(3);
    });

    it('connecting two output handles does not work', () => {
      const { container } = renderNodesFixture();
      const h1 = container.querySelector('.wasm-flow__handle.source[data-nodeid="Node-2"]')!;
      const h2 = container.querySelector('.wasm-flow__handle.source[data-nodeid="Node-4"]')!;
      const sc = getCenter(h1);
      const tc = getCenter(h2);

      pointerDrag(h1, sc, { x: tc.x - sc.x, y: tc.y - sc.y }, { steps: 4 });
      expect(container.querySelectorAll('.wasm-flow__edge')).toHaveLength(2);
    });

    it('connecting two input handles does not work', () => {
      const { container } = renderNodesFixture();
      const h1 = container.querySelector('.wasm-flow__handle.target[data-nodeid="Node-1"]')!;
      const h2 = container.querySelector('.wasm-flow__handle.target[data-nodeid="Node-3"]')!;
      const sc = getCenter(h1);
      const tc = getCenter(h2);

      pointerDrag(h1, sc, { x: tc.x - sc.x, y: tc.y - sc.y }, { steps: 4 });
      expect(container.querySelectorAll('.wasm-flow__edge')).toHaveLength(2);
    });

    it('connectable=false prevents connections', () => {
      const { container } = renderNodesFixture();
      const h1 = container.querySelector('.wasm-flow__handle.source[data-nodeid="Node-1"]')!;
      const h2 = container.querySelector('.wasm-flow__handle.target[data-nodeid="notConnectable"]')!;
      const sc = getCenter(h1);
      const tc = getCenter(h2);

      pointerDrag(h1, sc, { x: tc.x - sc.x, y: tc.y - sc.y }, { steps: 4 });
      expect(container.querySelectorAll('.wasm-flow__edge')).toHaveLength(2);
    });
  });

  it('hidden=true hides the node', () => {
    const { container } = renderNodesFixture();
    expect(container.querySelector('.wasm-flow__node[data-id="hidden"]')).toBeNull();
  });

  it('classes get applied', () => {
    const { container } = renderNodesFixture();
    expect(container.querySelector('.wasm-flow__node[data-id="Node-1"]')?.className).toContain(
      'playwright-test-class-123',
    );
  });

  it('styles get applied', () => {
    const { container } = renderNodesFixture();
    const node = container.querySelector('.wasm-flow__node[data-id="Node-1"]') as HTMLElement;
    expect(node.style.backgroundColor).toBe('rgb(255, 0, 0)');
  });
});
