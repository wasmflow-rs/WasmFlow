// @vitest-environment jsdom
import { cleanup, fireEvent, render } from '@testing-library/react';
import { afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { Controls, WasmFlow } from '../../index';
import {
  ensureWasmInit,
  getCenter,
  installBrowserMocks,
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
  mocks = installBrowserMocks({ paneWidth: 800, paneHeight: 600 });
});
afterEach(() => {
  cleanup();
  mocks.restore();
});

function isInsidePane(pane: Element, node: Element): boolean {
  const pr = pane.getBoundingClientRect();
  const nr = node.getBoundingClientRect();
  return (
    nr.x >= pr.x - 1 &&
    nr.y >= pr.y - 1 &&
    nr.x + nr.width <= pr.x + pr.width + 1 &&
    nr.y + nr.height <= pr.y + pr.height + 1
  );
}

function renderFixture() {
  return render(
    <WasmFlow
      defaultNodes={[makeNode('a', 100, 100), makeNode('b', 1200, 900)]}
      defaultEdges={[]}
      minZoom={0.25}
      maxZoom={4}
    >
      <Controls />
    </WasmFlow>,
  );
}

describe('e2e parity: controls', () => {
  it('renders the control buttons', () => {
    const { container } = renderFixture();
    const controls = container.querySelector('.wasm-flow__controls')!;
    expect(controls).toBeTruthy();
    expect(controls.querySelectorAll('.wasm-flow__controls-button')).toHaveLength(4);
    expect(container.querySelector('button[aria-label*="zoom in" i]')).toBeTruthy();
    expect(container.querySelector('button[aria-label*="zoom out" i]')).toBeTruthy();
    expect(container.querySelector('button[aria-label*="fit view" i]')).toBeTruthy();
    expect(container.querySelector('button[aria-label*="interactivity" i]')).toBeTruthy();
  });

  it('zooms in', async () => {
    const { container } = renderFixture();
    const viewport = container.querySelector('.wasm-flow__viewport')!;
    const zoomIn = container.querySelectorAll('.wasm-flow__controls-button')[0];

    fireEvent.click(zoomIn);
    await waitMs(220);

    expect(parseTransform(viewport).scale).toBeGreaterThan(1);
  });

  it('zooms out', async () => {
    const { container } = renderFixture();
    const viewport = container.querySelector('.wasm-flow__viewport')!;
    const zoomOut = container.querySelectorAll('.wasm-flow__controls-button')[1];

    fireEvent.click(zoomOut);
    await waitMs(220);

    expect(parseTransform(viewport).scale).toBeLessThan(1);
  });

  it('fits the view', async () => {
    const { container } = renderFixture();
    const pane = container.querySelector('.wasm-flow__pane')!;
    const nodeA = container.querySelector('.wasm-flow__node[data-id="a"]')!;
    const nodeB = container.querySelector('.wasm-flow__node[data-id="b"]')!;
    expect(isInsidePane(pane, nodeB)).toBe(false);

    const fitView = container.querySelectorAll('.wasm-flow__controls-button')[2];
    fireEvent.click(fitView);
    await waitMs(280);

    expect(isInsidePane(pane, nodeB)).toBe(true);
    expect(isInsidePane(pane, nodeA)).toBe(true);
  });

  it('toggles the interactivity', () => {
    const { container } = renderFixture();
    const node = container.querySelector('.wasm-flow__node[data-id="a"]') as HTMLElement;
    const interactive = container.querySelectorAll('.wasm-flow__controls-button')[3];
    const positionBefore = node.style.transform;

    // locked: nodes cannot be selected or dragged
    fireEvent.click(interactive);
    pointerClick(node);
    expect(node.className).not.toMatch(/\bselected\b/);

    pointerDrag(node, getCenter(node), { x: 100, y: 100 }, { steps: 5 });
    expect(node.style.transform).toBe(positionBefore);

    // unlocked again
    fireEvent.click(interactive);
    pointerClick(node);
    expect(node.className).toMatch(/\bselected\b/);

    pointerDrag(node, getCenter(node), { x: 100, y: 100 }, { steps: 5 });
    expect(node.style.transform).not.toBe(positionBefore);
  });
});
