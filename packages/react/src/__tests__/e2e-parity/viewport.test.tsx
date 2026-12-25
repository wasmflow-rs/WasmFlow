// @vitest-environment jsdom
import { useState } from 'react';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { useReactFlow, WasmFlow } from '../../index';
import {
  dispatchWheel,
  ensureWasmInit,
  getCenter,
  installBrowserMocks,
  makeNode,
  parseTransform,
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

function TransitionsNode() {
  const rf = useReactFlow();
  const [status, setStatus] = useState('idle');

  const track = (name: string, promise: Promise<boolean>) => {
    setStatus(`${name}: pending`);
    void promise.then((finished) => {
      setStatus(`${name}: ${finished ? 'ended' : 'interrupted'}`);
    });
  };

  return (
    <div>
      <output role="status">{status}</output>
      <button type="button" onClick={() => track('fit view', rf.fitView({ duration: 5000 }))}>
        fit view
      </button>
      <button
        type="button"
        onClick={() => track('set center', rf.setCenter(500, 500, { zoom: 2, duration: 5000 }))}
      >
        set center
      </button>
      <button type="button" onClick={() => track('zoom to', rf.zoomTo(2, { duration: 5000 }))}>
        zoom to
      </button>
      <button type="button" onClick={() => track('zoom in', rf.zoomIn({ duration: 5000 }))}>
        zoom in
      </button>
      <button
        type="button"
        onClick={() => track('set center briefly', rf.setCenter(300, 200, { zoom: 1.5, duration: 50 }))}
      >
        set center briefly
      </button>
      <button
        type="button"
        onClick={() => {
          const p = rf.setCenter(500, 500, { zoom: 2, duration: 5000 });
          void rf.setViewport({ x: 50, y: 50, zoom: 1 });
          track('set center then set viewport', p);
        }}
      >
        set center then set viewport
      </button>
      <button
        type="button"
        onClick={() => {
          const p1 = rf.fitView({ padding: 0.1, duration: 80 });
          void rf.fitView({ padding: 0.3, duration: 120 });
          track('fit view twice', p1);
        }}
      >
        fit view twice
      </button>
    </div>
  );
}

function renderViewportFixture() {
  return render(
    <WasmFlow
      nodeTypes={{ transitions: TransitionsNode }}
      defaultNodes={[
        makeNode('transitions', 100, 100, { type: 'transitions', width: 200, height: 100, measured: { width: 200, height: 100 } }),
        makeNode('other', 600, 400),
      ]}
      defaultEdges={[]}
    />,
  );
}

describe('e2e parity: viewport transitions', () => {
  for (const transition of ['fit view', 'set center', 'zoom to', 'zoom in']) {
    it(`${transition} resolves with false when a scroll interrupts it`, async () => {
      const { container } = renderViewportFixture();
      const pane = container.querySelector('.wasm-flow__pane')!;

      fireEvent.click(screen.getByRole('button', { name: transition }));
      expect(screen.getByRole('status').textContent).toBe(`${transition}: pending`);
      await waitMs(40);

      dispatchWheel(pane, { deltaY: 100, clientX: 10, clientY: 10 });
      await waitMs(40);

      expect(screen.getByRole('status').textContent).toBe(`${transition}: interrupted`);
    });
  }

  it('a transition that runs to the end resolves with true', async () => {
    renderViewportFixture();
    fireEvent.click(screen.getByRole('button', { name: 'set center briefly' }));
    await waitMs(180);
    expect(screen.getByRole('status').textContent).toBe('set center briefly: ended');
  });

  it('a transition resolves with false when a viewport change cancels it before it starts', async () => {
    renderViewportFixture();
    fireEvent.click(screen.getByRole('button', { name: 'set center then set viewport' }));
    await waitMs(40);
    expect(screen.getByRole('status').textContent).toBe('set center then set viewport: interrupted');
  });

  it('fit view called again during its transition settles when the last fit ends', async () => {
    const { container } = renderViewportFixture();
    const viewport = container.querySelector('.wasm-flow__viewport')!;

    fireEvent.click(screen.getByRole('button', { name: 'fit view twice' }));
    await waitMs(250);
    expect(screen.getByRole('status').textContent).toBe('fit view twice: ended');

    const settled = parseTransform(viewport);
    await waitMs(120);
    expect(parseTransform(viewport)).toEqual(settled);
  });

  it('an interrupted fit view does not run again when a node is dragged', async () => {
    const { container } = renderViewportFixture();
    const pane = container.querySelector('.wasm-flow__pane')!;
    const viewport = container.querySelector('.wasm-flow__viewport')!;
    const node = container.querySelector('.wasm-flow__node[data-id="transitions"]') as HTMLElement;

    fireEvent.click(screen.getByRole('button', { name: 'fit view' }));
    await waitMs(40);
    dispatchWheel(pane, { deltaY: 100, clientX: 10, clientY: 10 });
    await waitMs(40);
    expect(screen.getByRole('status').textContent).toBe('fit view: interrupted');

    const nodeBefore = node.style.transform;
    act(() => {
      pointerDrag(node, getCenter(node), { x: 25, y: 25 }, { steps: 3 });
    });
    expect(node.style.transform).not.toBe(nodeBefore);

    const afterDrag = parseTransform(viewport);
    await waitMs(120);
    expect(parseTransform(viewport)).toEqual(afterDrag);
  });
});
