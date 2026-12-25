// @vitest-environment jsdom
import { act, cleanup, render } from '@testing-library/react';
import { afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { WasmFlow } from '../../index';
import {
  dispatchWheel,
  ensureWasmInit,
  expectToBeWithin,
  getCenter,
  installBrowserMocks,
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

function getBoxInPane(pane: Element, el: Element) {
  const pb = pane.getBoundingClientRect();
  const eb = el.getBoundingClientRect();
  return {
    left: eb.x - pb.x,
    top: eb.y - pb.y,
    right: eb.x + eb.width - pb.x,
    bottom: eb.y + eb.height - pb.y,
    paneWidth: pb.width,
    paneHeight: pb.height,
  };
}

function expectInsidePane(pane: Element, el: Element) {
  const box = getBoxInPane(pane, el);
  expect(box.left).toBeGreaterThanOrEqual(-1);
  expect(box.top).toBeGreaterThanOrEqual(-1);
  expect(box.right).toBeLessThanOrEqual(box.paneWidth + 1);
  expect(box.bottom).toBeLessThanOrEqual(box.paneHeight + 1);
}

describe('e2e parity: view-props', () => {
  it('fitView fits nodes that are initially outside of the view', () => {
    const { container } = render(
      <WasmFlow
        defaultNodes={[makeNode('a', -500, -500), makeNode('b', 1500, 1200)]}
        defaultEdges={[]}
        fitView
        minZoom={0.1}
      />,
    );
    const pane = container.querySelector('.wasm-flow__pane')!;
    const nodes = container.querySelectorAll('.wasm-flow__node');
    expect(nodes).toHaveLength(2);
    expectInsidePane(pane, nodes[0]);
    expectInsidePane(pane, nodes[1]);
  });

  it('fitViewOptions applies pixel padding', () => {
    const { container } = render(
      <WasmFlow
        defaultNodes={[makeNode('a', 0, 0, { width: 200, height: 100, measured: { width: 200, height: 100 } })]}
        defaultEdges={[]}
        fitView
        fitViewOptions={{ padding: '100px' }}
        maxZoom={10}
      />,
    );
    const pane = container.querySelector('.wasm-flow__pane')!;
    const box = getBoxInPane(pane, container.querySelector('.wasm-flow__node')!);
    const paddings = [box.left, box.top, box.paneWidth - box.right, box.paneHeight - box.bottom];
    for (const p of paddings) {
      expect(p).toBeGreaterThanOrEqual(99);
    }
    expectToBeWithin(Math.min(...paddings), 100, 2);
  });

  it('clamps a default viewport zoom below minZoom', () => {
    const { container } = render(
      <WasmFlow
        defaultNodes={[makeNode('a', 100, 100)]}
        defaultEdges={[]}
        minZoom={1}
        defaultViewport={{ x: 0, y: 0, zoom: 0.25 }}
      />,
    );
    expect(parseTransform(container.querySelector('.wasm-flow__viewport')!).scale).toBe(1);
  });

  it('clamps a default viewport zoom above maxZoom', () => {
    const { container } = render(
      <WasmFlow
        defaultNodes={[makeNode('a', 100, 100)]}
        defaultEdges={[]}
        maxZoom={1.5}
        defaultViewport={{ x: 0, y: 0, zoom: 3 }}
      />,
    );
    expect(parseTransform(container.querySelector('.wasm-flow__viewport')!).scale).toBe(1.5);
  });

  it('snapToGrid snaps dragged nodes to the snapGrid', () => {
    const { container } = render(
      <WasmFlow
        defaultNodes={[makeNode('a', 200, 200)]}
        defaultEdges={[]}
        snapToGrid
        snapGrid={[100, 100]}
      />,
    );
    const pane = container.querySelector('.wasm-flow__pane')!;
    const node = container.querySelector('.wasm-flow__node')!;
    pointerDrag(node, getCenter(node), { x: 130, y: 130 }, { steps: 5 });
    const box = getBoxInPane(pane, node);
    expectToBeWithin(box.left, 300);
    expectToBeWithin(box.top, 300);
  });

  it('onlyRenderVisibleElements only renders nodes inside of the view', () => {
    const { container } = render(
      <WasmFlow
        defaultNodes={[makeNode('visible', 100, 100), makeNode('offscreen', 2000, 2000)]}
        defaultEdges={[]}
        onlyRenderVisibleElements
        minZoom={0.1}
      />,
    );
    expect(container.querySelectorAll('.wasm-flow__node')).toHaveLength(1);
    expect(container.querySelector('.wasm-flow__node[data-id="visible"]')).toBeTruthy();

    const pane = container.querySelector('.wasm-flow__pane')!;
    dispatchWheel(pane, { deltaY: 5000, clientX: 400, clientY: 300 });
    expect(container.querySelectorAll('.wasm-flow__node')).toHaveLength(2);
  });

  it('translateExtent restricts panning', () => {
    const { container } = render(
      <WasmFlow
        defaultNodes={[makeNode('a', 100, 100)]}
        defaultEdges={[]}
        translateExtent={[
          [0, 0],
          [1200, 1000],
        ]}
      />,
    );
    const pane = container.querySelector('.wasm-flow__pane')!;
    const viewport = container.querySelector('.wasm-flow__viewport')!;

    pointerDrag(pane, { x: 600, y: 400 }, { x: 100, y: 100 }, { steps: 4 });
    expect(parseTransform(viewport)).toEqual({ translateX: 0, translateY: 0, scale: 1 });

    pointerDrag(pane, { x: 600, y: 400 }, { x: -100, y: -100 }, { steps: 4 });
    expect(parseTransform(viewport)).toEqual({ translateX: -100, translateY: -100, scale: 1 });
  });

  it('nodeExtent keeps nodes inside of the extent', () => {
    const { container } = render(
      <WasmFlow
        defaultNodes={[makeNode('a', 500, 500)]}
        defaultEdges={[]}
        nodeExtent={[
          [0, 0],
          [300, 300],
        ]}
      />,
    );
    const pane = container.querySelector('.wasm-flow__pane')!;
    const node = container.querySelector('.wasm-flow__node')!;

    let box = getBoxInPane(pane, node);
    expectToBeWithin(box.right, 300);
    expectToBeWithin(box.bottom, 300);

    pointerDrag(node, getCenter(node), { x: 300, y: 300 }, { steps: 5 });
    box = getBoxInPane(pane, node);
    expectToBeWithin(box.right, 300);
    expectToBeWithin(box.bottom, 300);
  });

  describe('preventScrolling', () => {
    it('prevents page scrolling by default', () => {
      const { container } = render(<WasmFlow defaultNodes={[makeNode('a')]} defaultEdges={[]} />);
      const pane = container.querySelector('.wasm-flow__pane')!;
      const ev = dispatchWheel(pane, { deltaY: 100, clientX: 400, clientY: 300 });
      expect(ev.defaultPrevented).toBe(true);
    });

    it('lets the page scroll and does not zoom when disabled', () => {
      const { container } = render(
        <WasmFlow
          defaultNodes={[makeNode('a')]}
          defaultEdges={[]}
          preventScrolling={false}
          zoomOnScroll={false}
        />,
      );
      const pane = container.querySelector('.wasm-flow__pane')!;
      const viewport = container.querySelector('.wasm-flow__viewport')!;
      const ev = dispatchWheel(pane, { deltaY: 100, clientX: 400, clientY: 300 });
      expect(ev.defaultPrevented).toBe(false);
      expect(parseTransform(viewport).scale).toBe(1);
    });

    it('binds a non-passive wheel listener by default and omits it when no wheel interaction is enabled', () => {
      const calls: Array<{ type: string; passive?: boolean }> = [];
      const origAdd = EventTarget.prototype.addEventListener;
      EventTarget.prototype.addEventListener = function (
        this: EventTarget,
        type: string,
        listener: EventListenerOrEventListenerObject | null,
        options?: boolean | AddEventListenerOptions,
      ) {
        if (type === 'wheel' && this instanceof Element && this.classList.contains('wasm-flow__pane')) {
          calls.push({
            type,
            passive: typeof options === 'object' ? options.passive : false,
          });
        }
        return origAdd.call(this, type, listener, options);
      };

      try {
        act(() => {
          render(<WasmFlow defaultNodes={[makeNode('a')]} defaultEdges={[]} />);
        });
        expect(calls.some((c) => !c.passive)).toBe(true);

        cleanup();
        calls.length = 0;

        act(() => {
          render(
            <WasmFlow
              defaultNodes={[makeNode('a')]}
              defaultEdges={[]}
              preventScrolling={false}
              zoomOnScroll={false}
              zoomOnPinch={false}
              panOnScroll={false}
            />,
          );
        });
        expect(calls.filter((c) => !c.passive)).toHaveLength(0);
      } finally {
        EventTarget.prototype.addEventListener = origAdd;
      }
    });
  });

  describe('attributionPosition', () => {
    it('renders the attribution in the bottom right corner by default', () => {
      const { container } = render(<WasmFlow defaultNodes={[makeNode('a')]} defaultEdges={[]} />);
      const pane = container.querySelector('.wasm-flow__pane')!;
      const attr = container.querySelector('.wasm-flow__attribution')!;
      const box = getBoxInPane(pane, attr);
      expectToBeWithin(box.right, box.paneWidth);
      expectToBeWithin(box.bottom, box.paneHeight);
    });

    it('renders the attribution in the given position', () => {
      const { container } = render(
        <WasmFlow
          defaultNodes={[makeNode('a')]}
          defaultEdges={[]}
          attributionPosition="top-left"
        />,
      );
      const pane = container.querySelector('.wasm-flow__pane')!;
      const attr = container.querySelector('.wasm-flow__attribution')!;
      const box = getBoxInPane(pane, attr);
      expectToBeWithin(box.left, 0);
      expectToBeWithin(box.top, 0);
    });
  });
});
