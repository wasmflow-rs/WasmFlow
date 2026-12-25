// @vitest-environment jsdom
import { act, cleanup, render } from '@testing-library/react';
import { afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { WasmFlow } from '../../index';
import {
  dispatchPointer,
  ensureWasmInit,
  flushFrames,
  getCenter,
  installBrowserMocks,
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

function renderFixture() {
  return render(
    <WasmFlow
      defaultNodes={[
        {
          id: 'parent',
          type: 'group',
          position: { x: 80, y: 60 },
          width: 320,
          height: 1000,
          measured: { width: 320, height: 1000 },
          data: {},
        },
        {
          id: 'child',
          parentId: 'parent',
          extent: 'parent',
          position: { x: 60, y: 50 },
          width: 80,
          height: 50,
          measured: { width: 80, height: 50 },
          data: { label: 'child' },
        },
      ]}
      defaultEdges={[]}
    />,
  );
}

describe('e2e parity: parent-extent-autopan', () => {
  it('only pans in the direction a child can still move', async () => {
    const { container } = renderFixture();
    const viewport = container.querySelector('.wasm-flow__viewport')!;
    const parent = container.querySelector('.wasm-flow__node[data-id="parent"]')!;
    const child = container.querySelector('.wasm-flow__node[data-id="child"]')!;
    const before = parseTransform(viewport);
    const start = getCenter(child);

    pointerDrag(child, start, { x: 795 - start.x, y: 595 - start.y }, { steps: 6, release: false });
    await flushFrames(8, 100);

    const after = parseTransform(viewport);
    expect(after.translateY).not.toBe(before.translateY);
    expect(after.translateX).toBe(before.translateX);

    const pb = parent.getBoundingClientRect();
    const cb = child.getBoundingClientRect();
    expect(cb.x + cb.width).toBeCloseTo(pb.x + pb.width, 0);

    act(() => {
      dispatchPointer(document, 'pointerup', { clientX: 795, clientY: 595, buttons: 0 });
    });
  });

  it('keeps the viewport still at a corner that blocks both axes', async () => {
    const { container } = renderFixture();
    const viewport = container.querySelector('.wasm-flow__viewport')!;
    const parent = container.querySelector('.wasm-flow__node[data-id="parent"]')!;
    const child = container.querySelector('.wasm-flow__node[data-id="child"]')!;
    const before = parseTransform(viewport);
    const start = getCenter(child);

    pointerDrag(child, start, { x: 5 - start.x, y: 5 - start.y }, { steps: 6, release: false });
    await flushFrames(6, 60);

    const pb = parent.getBoundingClientRect();
    const cb = child.getBoundingClientRect();
    expect(cb.x).toBeCloseTo(pb.x, 0);
    expect(cb.y).toBeCloseTo(pb.y, 0);
    expect(parseTransform(viewport)).toEqual(before);

    act(() => {
      dispatchPointer(document, 'pointerup', { clientX: 5, clientY: 5, buttons: 0 });
    });
  });

  it('still auto-pans when dragging the parent', async () => {
    const { container } = renderFixture();
    const viewport = container.querySelector('.wasm-flow__viewport')!;
    const parent = container.querySelector('.wasm-flow__node[data-id="parent"]')!;
    const before = parseTransform(viewport);
    const pb = parent.getBoundingClientRect();

    pointerDrag(
      parent,
      { x: pb.x + 20, y: pb.y + 20 },
      { x: 795 - (pb.x + 20), y: 80 - (pb.y + 20) },
      { steps: 6, release: false },
    );
    await flushFrames(8, 100);

    expect(parseTransform(viewport).translateX).not.toBe(before.translateX);
    act(() => {
      dispatchPointer(document, 'pointerup', { clientX: 795, clientY: 80, buttons: 0 });
    });
  });
});
