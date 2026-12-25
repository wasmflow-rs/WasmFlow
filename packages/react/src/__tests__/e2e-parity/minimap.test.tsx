// @vitest-environment jsdom
import { cleanup, render } from '@testing-library/react';
import { afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { MiniMap, WasmFlow } from '../../index';
import {
  dispatchWheel,
  ensureWasmInit,
  getCenter,
  installBrowserMocks,
  makeNode,
  pointerDrag,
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

function renderMiniMapFixture() {
  return render(
    <WasmFlow
      defaultNodes={[
        makeNode('a', 100, 100),
        makeNode('b', 300, 200),
        makeNode('hidden', 500, 500, { hidden: true }),
      ]}
      defaultEdges={[]}
    >
      <MiniMap />
    </WasmFlow>,
  );
}

describe('e2e parity: minimap', () => {
  it('renders the minimap with a viewport mask', () => {
    const { container } = renderMiniMapFixture();
    expect(container.querySelector('.wasm-flow__minimap')).toBeTruthy();
    expect(container.querySelector('.wasm-flow__minimap-mask')).toBeTruthy();
  });

  it('renders one minimap node per visible node', () => {
    const { container } = renderMiniMapFixture();
    expect(container.querySelectorAll('.wasm-flow__node')).toHaveLength(2);
    expect(container.querySelectorAll('.wasm-flow__minimap-node')).toHaveLength(2);
  });

  it('moves the minimap node when a node is dragged', () => {
    const { container } = renderMiniMapFixture();
    const minimapNode = container.querySelector('.wasm-flow__minimap-node')!;
    expect(minimapNode.getAttribute('x')).toBe('100');
    expect(minimapNode.getAttribute('y')).toBe('100');

    const nodeA = container.querySelector('.wasm-flow__node[data-id="a"]')!;
    pointerDrag(nodeA, getCenter(nodeA), { x: 100, y: 50 }, { steps: 5 });

    expect(minimapNode.getAttribute('x')).toBe('200');
    expect(minimapNode.getAttribute('y')).toBe('150');
  });

  it('updates the viewport mask when the pane is dragged', () => {
    const { container } = renderMiniMapFixture();
    const mask = container.querySelector('.wasm-flow__minimap-mask')!;
    const pane = container.querySelector('.wasm-flow__pane')!;
    const before = mask.getAttribute('d');

    pointerDrag(pane, { x: 700, y: 500 }, { x: 100, y: 50 }, { steps: 5 });
    expect(mask.getAttribute('d')).not.toBe(before);
  });

  it('updates the viewport mask when the pane is zoomed', () => {
    const { container } = renderMiniMapFixture();
    const mask = container.querySelector('.wasm-flow__minimap-mask')!;
    const pane = container.querySelector('.wasm-flow__pane')!;
    const before = mask.getAttribute('d');

    dispatchWheel(pane, { deltaY: -100, clientX: 700, clientY: 500 });
    expect(mask.getAttribute('d')).not.toBe(before);
  });

  describe('MiniMap size', () => {
    it('uses the width and height props for the minimap svg', () => {
      const { container } = render(
        <WasmFlow defaultNodes={[makeNode('a', 100, 100), makeNode('b', 300, 200)]} defaultEdges={[]}>
          <MiniMap width={240} height={180} />
        </WasmFlow>,
      );

      const svg = container.querySelector('.wasm-flow__minimap-svg')!;
      expect(container.querySelectorAll('.wasm-flow__minimap-node')).toHaveLength(2);
      expect(svg.getAttribute('width')).toBe('240');
      expect(svg.getAttribute('height')).toBe('180');
      const viewBox = svg.getAttribute('viewBox')!.split(' ').map(Number);
      expect(viewBox).toHaveLength(4);
      viewBox.forEach((v) => expect(Number.isNaN(v)).toBe(false));
    });

    it('supports string width and height in the style prop', () => {
      const { container } = render(
        <WasmFlow defaultNodes={[makeNode('a', 100, 100), makeNode('b', 300, 200)]} defaultEdges={[]}>
          <MiniMap style={{ width: '240px', height: '180px' }} />
        </WasmFlow>,
      );

      const svg = container.querySelector('.wasm-flow__minimap-svg')!;
      expect(container.querySelectorAll('.wasm-flow__minimap-node')).toHaveLength(2);
      expect(svg.getAttribute('width')).toBe('240');
      expect(svg.getAttribute('height')).toBe('180');
      const viewBox = svg.getAttribute('viewBox')!.split(' ').map(Number);
      expect(viewBox).toHaveLength(4);
      viewBox.forEach((v) => expect(Number.isNaN(v)).toBe(false));
    });
  });
});
