// @vitest-environment jsdom
import { act, cleanup, render } from '@testing-library/react';
import { afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { WasmFlow } from '../../index';
import {
  createTouchEvent,
  dispatchKeyDown,
  dispatchKeyUp,
  dispatchPointer,
  dispatchWheel,
  ensureWasmInit,
  flushFrames,
  getCenter,
  installBrowserMocks,
  makeEdge,
  makeNode,
  parseTransform,
  pointerDrag,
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

describe('e2e parity: pane', () => {
  describe('Pane default', () => {
    function renderDefaultPane() {
      return render(
        <WasmFlow
          defaultNodes={[makeNode('1', 200, 200), makeNode('2', 450, 200)]}
          defaultEdges={[makeEdge('first-edge', '1', '2')]}
          minZoom={0.25}
          maxZoom={4}
        />,
      );
    }

    it('panning the pane moves the viewport', () => {
      const { container } = renderDefaultPane();
      const pane = container.querySelector('.wasm-flow__pane')!;
      const viewport = container.querySelector('.wasm-flow__viewport')!;
      const before = parseTransform(viewport);

      pointerDrag(pane, { x: 400, y: 300 }, { x: 100, y: 100 }, { steps: 4, release: false });
      const after = parseTransform(viewport);
      expect(100 - Math.floor(after.translateX - before.translateX)).toBeLessThan(1);
      expect(100 - Math.floor(after.translateY - before.translateY)).toBeLessThan(1);
      dispatchPointer(document, 'pointerup', { clientX: 500, clientY: 400, buttons: 0 });
    });

    it('scrolling the default pane zooms it', () => {
      const { container } = renderDefaultPane();
      const pane = container.querySelector('.wasm-flow__pane')!;
      const viewport = container.querySelector('.wasm-flow__viewport')!;
      const before = parseTransform(viewport);

      dispatchWheel(pane, { deltaY: 100, clientX: 400, clientY: 300 });
      expect(parseTransform(viewport).scale).not.toBe(before.scale);
    });

    it('clamps zoom out at minZoom', () => {
      const { container } = renderDefaultPane();
      const pane = container.querySelector('.wasm-flow__pane')!;
      const viewport = container.querySelector('.wasm-flow__viewport')!;

      dispatchWheel(pane, { deltaX: 5000, deltaY: 5000, clientX: 400, clientY: 300 });
      expect(parseTransform(viewport).scale).toBe(0.25);
    });

    it('clamps zoom in at maxZoom', () => {
      const { container } = renderDefaultPane();
      const pane = container.querySelector('.wasm-flow__pane')!;
      const viewport = container.querySelector('.wasm-flow__viewport')!;

      dispatchWheel(pane, { deltaX: -5000, deltaY: -5000, clientX: 400, clientY: 300 });
      expect(parseTransform(viewport).scale).toBe(4);
    });

    it('autoPanOnNodeDrag pans viewport near top-left edge', async () => {
      const { container } = renderDefaultPane();
      const viewport = container.querySelector('.wasm-flow__viewport')!;
      const node = container.querySelector('.wasm-flow__node[data-id="1"]')!;
      const before = parseTransform(viewport);
      const start = getCenter(node);

      pointerDrag(node, start, { x: 10 - start.x, y: 10 - start.y }, { steps: 4, release: false });
      await flushFrames(6, 60);
      const after = parseTransform(viewport);
      expect(after.translateX).toBeGreaterThan(before.translateX);
      expect(after.translateY).toBeGreaterThan(before.translateY);
      act(() => {
        dispatchPointer(document, 'pointerup', { clientX: 10, clientY: 10, buttons: 0 });
      });
    });

    it('autoPanOnConnect pans viewport near edge', async () => {
      const { container } = renderDefaultPane();
      const viewport = container.querySelector('.wasm-flow__viewport')!;
      const handle = container.querySelector('[data-id="1"] .wasm-flow__handle')!;
      const before = parseTransform(viewport);
      const start = getCenter(handle);

      pointerDrag(handle, start, { x: -start.x, y: -start.y }, { steps: 2, release: false });
      await flushFrames(8, 120);
      const after = parseTransform(viewport);
      expect(after.translateX).not.toBe(before.translateX);
      expect(after.translateY).not.toBe(before.translateY);
      act(() => {
        dispatchPointer(document, 'pointerup', { clientX: 0, clientY: 0, buttons: 0 });
      });
    });
  });

  describe('Pane non-default', () => {
    function renderNonDefaultPane() {
      return render(
        <WasmFlow
          defaultNodes={[makeNode('1', 100, 100), makeNode('2', 350, 100)]}
          defaultEdges={[makeEdge('first-edge', '1', '2')]}
          panOnScroll
          panOnDrag={[1, 2]}
          selectionOnDrag
          defaultViewport={{ x: 1.23, y: 9.87, zoom: 1.234 }}
        />,
      );
    }

    it('panOnScroll pans the pane on scrolling', () => {
      const { container } = renderNonDefaultPane();
      const pane = container.querySelector('.wasm-flow__pane')!;
      const viewport = container.querySelector('.wasm-flow__viewport')!;
      const before = parseTransform(viewport);

      dispatchWheel(pane, { deltaX: 100, deltaY: 100, clientX: 400, clientY: 300 });
      const after = parseTransform(viewport);
      expect(after.translateX).not.toBe(before.translateX);
      expect(after.translateY).not.toBe(before.translateY);
    });

    it('applies initial defaultViewport', () => {
      const { container } = renderNonDefaultPane();
      const viewport = container.querySelector('.wasm-flow__viewport')!;
      const vp = parseTransform(viewport);
      expect(vp.translateX).toBe(1.23);
      expect(vp.translateY).toBe(9.87);
      expect(vp.scale).toBe(1.234);
    });

    it('touch drag pans when primary mouse drag is reserved for selection', () => {
      const { container } = renderNonDefaultPane();
      const pane = container.querySelector('.wasm-flow__pane')!;
      const viewport = container.querySelector('.wasm-flow__viewport')!;
      const before = parseTransform(viewport);

      act(() => {
        pane.dispatchEvent(createTouchEvent('touchstart', pane, [{ x: 600, y: 450, id: 0 }]));
        for (let step = 1; step <= 4; step++) {
          pane.dispatchEvent(
            createTouchEvent('touchmove', pane, [
              { x: 600 - 20 * step, y: 450 - 20 * step, id: 0 },
            ]),
          );
        }
      });

      expect(parseTransform(viewport).translateX).not.toBe(before.translateX);
      expect(container.querySelector('.wasm-flow__selection')).toBeNull();
      act(() => {
        pane.dispatchEvent(createTouchEvent('touchend', pane, [{ x: 520, y: 370, id: 0 }]));
      });
    });

    it('selection key keeps touch drag in selection mode', () => {
      const { container } = renderNonDefaultPane();
      const pane = container.querySelector('.wasm-flow__pane')!;
      const viewport = container.querySelector('.wasm-flow__viewport')!;
      const before = parseTransform(viewport);

      dispatchKeyDown(window, 'Shift', 'ShiftLeft', { shiftKey: true });
      expect(pane.className).toMatch(/\bselection\b/);

      pointerDrag(
        pane,
        { x: 600, y: 450 },
        { x: -80, y: -80 },
        { steps: 4, pointerType: 'touch', modifiers: { shiftKey: true }, release: false },
      );

      expect(container.querySelector('.wasm-flow__selection')).toBeTruthy();
      expect(parseTransform(viewport)).toEqual(before);

      act(() => {
        dispatchPointer(document, 'pointerup', {
          clientX: 520,
          clientY: 370,
          pointerType: 'touch',
          buttons: 0,
        });
      });
      dispatchKeyUp(window, 'Shift', 'ShiftLeft');
    });

    it('primary mouse drag still creates a selection marquee', () => {
      const { container } = renderNonDefaultPane();
      const pane = container.querySelector('.wasm-flow__pane')!;
      const viewport = container.querySelector('.wasm-flow__viewport')!;
      const before = parseTransform(viewport);

      pointerDrag(pane, { x: 600, y: 450 }, { x: -80, y: -80 }, { steps: 4, release: false });
      expect(container.querySelector('.wasm-flow__selection')).toBeTruthy();
      expect(parseTransform(viewport)).toEqual(before);
      act(() => {
        dispatchPointer(document, 'pointerup', { clientX: 520, clientY: 370, buttons: 0 });
      });
    });

    it('right mouse drag pans the pane', () => {
      const { container } = renderNonDefaultPane();
      const pane = container.querySelector('.wasm-flow__pane')!;
      const viewport = container.querySelector('.wasm-flow__viewport')!;
      const before = parseTransform(viewport);

      pointerDrag(pane, { x: 600, y: 450 }, { x: -80, y: -80 }, { button: 2, steps: 4 });
      const after = parseTransform(viewport);
      expect(after.translateX).toBeCloseTo(before.translateX - 80, 0);
      expect(after.translateY).toBeCloseTo(before.translateY - 80, 0);
      expect(container.querySelector('.wasm-flow__selection')).toBeNull();
    });
  });

  describe('Pane activation keys', () => {
    it('Control and primary-button drag pans the pane', () => {
      const { container } = render(
        <WasmFlow
          defaultNodes={[makeNode('1', 100, 100), makeNode('2', 300, 100)]}
          defaultEdges={[makeEdge('first-edge', '1', '2')]}
          panOnDrag={false}
          panActivationKeyCode="Control"
        />,
      );
      const pane = container.querySelector('.wasm-flow__pane')!;
      const viewport = container.querySelector('.wasm-flow__viewport')!;
      const before = parseTransform(viewport);

      dispatchKeyDown(window, 'Control', 'ControlLeft', { ctrlKey: true });
      pointerDrag(pane, { x: 400, y: 300 }, { x: 100, y: 100 }, { steps: 4, modifiers: { ctrlKey: true } });
      dispatchKeyUp(window, 'Control', 'ControlLeft');

      const after = parseTransform(viewport);
      expect(100 - Math.floor(after.translateX - before.translateX)).toBeLessThan(1);
      expect(100 - Math.floor(after.translateY - before.translateY)).toBeLessThan(1);
    });
  });
});
