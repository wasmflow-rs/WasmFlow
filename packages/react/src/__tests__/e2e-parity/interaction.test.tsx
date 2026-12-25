// @vitest-environment jsdom
import { cleanup, fireEvent, render } from '@testing-library/react';
import { afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { WasmFlow } from '../../index';
import {
  dispatchWheel,
  ensureWasmInit,
  getCenter,
  installBrowserMocks,
  makeEdge,
  makeNode,
  parseTransform,
  pointerClick,
  pointerDrag,
  waitMs,
  type BrowserMockHandle,
} from './helpers';

let mocks: BrowserMockHandle;
beforeAll(ensureWasmInit);
beforeEach(() => {
  mocks = installBrowserMocks();
});
afterEach(() => {
  cleanup();
  mocks.restore();
});

for (const enabled of [true, false]) {
  describe(`e2e parity: interaction (${enabled ? 'enabled' : 'disabled'})`, () => {
    function renderFixture() {
      return render(
        <WasmFlow
          defaultNodes={[makeNode('a', 100, 100), makeNode('b', 300, 200)]}
          defaultEdges={[makeEdge('ab', 'a', 'b')]}
          nodesDraggable={enabled}
          nodesConnectable={enabled}
          elementsSelectable={enabled}
          zoomOnScroll={enabled}
          zoomOnDoubleClick={enabled}
        />,
      );
    }

    it(`${enabled ? 'selects' : 'does not select'} a node by click`, () => {
      const { container } = renderFixture();
      const node = container.querySelector('.wasm-flow__node[data-id="a"]')!;
      pointerClick(node);
      if (enabled) {
        expect(node.className).toMatch(/\bselected\b/);
      } else {
        expect(node.className).not.toMatch(/\bselected\b/);
      }
    });

    it(`${enabled ? 'selects' : 'does not select'} an edge by click`, () => {
      const { container } = renderFixture();
      const edge = container.querySelector('.wasm-flow__edge[data-id="ab"]')!;
      fireEvent.click(edge);
      if (enabled) {
        expect(edge.getAttribute('class')).toMatch(/\bselected\b/);
      } else {
        expect(edge.getAttribute('class')).not.toMatch(/\bselected\b/);
      }
    });

    it(`${enabled ? 'drags' : 'does not drag'} a node`, () => {
      const { container } = renderFixture();
      const node = container.querySelector('.wasm-flow__node[data-id="a"]') as HTMLElement;
      const before = node.style.transform;
      pointerDrag(node, getCenter(node), { x: 100, y: 100 }, { steps: 5 });
      if (enabled) {
        expect(node.style.transform).not.toBe(before);
      } else {
        expect(node.style.transform).toBe(before);
      }
    });

    it(`${enabled ? 'connects' : 'does not connect'} two nodes`, () => {
      const { container } = renderFixture();
      const source = container.querySelector('.wasm-flow__handle.source[data-nodeid="b"]')!;
      const target = container.querySelector('.wasm-flow__handle.target[data-nodeid="a"]')!;
      const sc = getCenter(source);
      const tc = getCenter(target);
      pointerDrag(source, sc, { x: tc.x - sc.x, y: tc.y - sc.y }, { steps: 5 });
      expect(container.querySelectorAll('.wasm-flow__edge')).toHaveLength(enabled ? 2 : 1);
    });

    it(`${enabled ? 'zooms' : 'does not zoom'} on scroll`, () => {
      const { container } = renderFixture();
      const pane = container.querySelector('.wasm-flow__pane')!;
      const viewport = container.querySelector('.wasm-flow__viewport')!;
      dispatchWheel(pane, { deltaY: -100, clientX: 700, clientY: 500 });
      if (enabled) {
        expect(parseTransform(viewport).scale).toBeGreaterThan(1);
      } else {
        expect(parseTransform(viewport).scale).toBe(1);
      }
    });

    it(`${enabled ? 'zooms' : 'does not zoom'} on double click`, async () => {
      const { container } = renderFixture();
      const pane = container.querySelector('.wasm-flow__pane')!;
      const viewport = container.querySelector('.wasm-flow__viewport')!;
      fireEvent.doubleClick(pane, { clientX: 700, clientY: 500 });
      await waitMs(220);
      if (enabled) {
        expect(parseTransform(viewport).scale).toBeGreaterThan(1);
      } else {
        expect(parseTransform(viewport).scale).toBe(1);
      }
    });
  });
}
