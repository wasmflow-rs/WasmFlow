// @vitest-environment jsdom
import { cleanup, render } from '@testing-library/react';
import { afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { NodeResizer, WasmFlow } from '../../index';
import {
  ensureWasmInit,
  expectToBeWithin,
  getCenter,
  installBrowserMocks,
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

const ResizableChildNode = () => (
  <>
    <NodeResizer isVisible />
    <div>Child</div>
  </>
);

function setup() {
  const { container } = render(
    <WasmFlow
      snapToGrid
      snapGrid={[20, 20]}
      nodeTypes={{ resizableChild: ResizableChildNode }}
      defaultNodes={[
        {
          id: 'parent',
          type: 'group',
          data: {},
          position: { x: 100, y: 100 },
          width: 400,
          height: 300,
          measured: { width: 400, height: 300 },
        },
        {
          id: 'child',
          type: 'resizableChild',
          data: {},
          parentId: 'parent',
          expandParent: true,
          position: { x: 20, y: 20 },
          width: 100,
          height: 60,
          measured: { width: 100, height: 60 },
        },
      ]}
      defaultEdges={[]}
    />,
  );

  const parent = container.querySelector('.wasm-flow__node[data-id="parent"]')!;
  const child = container.querySelector('.wasm-flow__node[data-id="child"]')!;
  const handle = child.querySelector('.wasm-flow__resize-control.handle.top.left')!;
  expect(handle).toBeTruthy();

  const parentBox = parent.getBoundingClientRect();
  const childBox = child.getBoundingClientRect();
  expectToBeWithin(childBox.x - parentBox.x, 20);

  return { parent, child, handle, parentBox, childBox, start: getCenter(handle) };
}

describe('e2e parity: node-resizer', () => {
  it('moves a child with expandParent to the parent edge when resized to position 0', () => {
    const { child, handle, parentBox, childBox, start } = setup();

    pointerDrag(handle, start, { x: -20, y: 0 }, { steps: 2 });

    const resizedBox = child.getBoundingClientRect();
    expectToBeWithin(resizedBox.width, childBox.width + 20);
    expectToBeWithin(resizedBox.x - parentBox.x, 0);
    expectToBeWithin(resizedBox.x + resizedBox.width, childBox.x + childBox.width);
  });

  it('expands the parent and clamps the child at 0 when resized past the parent edge', () => {
    const { parent, child, handle, parentBox, childBox, start } = setup();

    pointerDrag(handle, start, { x: -40, y: 0 }, { steps: 2 });

    const resizedParentBox = parent.getBoundingClientRect();
    const resizedBox = child.getBoundingClientRect();

    expectToBeWithin(resizedParentBox.x, parentBox.x - 20);
    expectToBeWithin(resizedParentBox.x + resizedParentBox.width, parentBox.x + parentBox.width);
    expectToBeWithin(resizedBox.x - resizedParentBox.x, 0);
    expectToBeWithin(resizedBox.width, childBox.width + 40);
    expectToBeWithin(resizedBox.x + resizedBox.width, childBox.x + childBox.width);
  });
});
