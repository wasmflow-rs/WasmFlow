// @vitest-environment jsdom
import { act, cleanup, fireEvent, render } from '@testing-library/react';
import { afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import {
  Handle,
  Position,
  WasmFlow,
  type Edge,
  type Node,
} from '../../index';
import {
  dispatchPointer,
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
afterEach(async () => {
  cleanup();
  mocks.restore();
  await waitMs(0);
});

const EndDisabledNode = () => (
  <div>
    <Handle type="source" position={Position.Right} isConnectableEnd={false} />
  </div>
);

function renderFixture(opts?: { selectionOnDrag?: boolean; endDisabled?: boolean }) {
  const events: string[] = [];
  const nodes: Node[] = opts?.endDisabled
    ? [makeNode('1', 50, 50, { type: 'endDisabled' }), makeNode('2', 300, 50)]
    : [makeNode('1', 50, 50), makeNode('2', 300, 50)];

  const result = render(
    <WasmFlow
      defaultNodes={nodes}
      defaultEdges={[] as Edge[]}
      nodeTypes={opts?.endDisabled ? { endDisabled: EndDisabledNode } : undefined}
      panOnDrag={!opts?.selectionOnDrag}
      selectionOnDrag={opts?.selectionOnDrag}
      onClickConnectStart={() => events.push('click-connect-start')}
      onClickConnectEnd={(_e, state) => events.push(`click-connect-end ${JSON.stringify(state)}`)}
      onPaneClick={() => events.push('pane-click')}
    />,
  );
  return { ...result, events };
}

describe('e2e parity: click-connect', () => {
  for (const selectionOnDrag of [false, true]) {
    const label = selectionOnDrag ? 'click-connect-selection' : 'click-connect';
    it(`pane click cancels a pending connection (${label})`, () => {
      const { container, events } = renderFixture({ selectionOnDrag });
      const source = container.querySelector('[data-nodeid="1"].source')!;
      const target = container.querySelector('[data-nodeid="2"].target')!;
      const pane = container.querySelector('.wasm-flow__pane')!;

      fireEvent.click(source);
      expect(events.filter((e) => e === 'click-connect-start')).toHaveLength(1);

      fireEvent.click(pane, { clientX: 20, clientY: 20 });

      expect(events.filter((e) => e.startsWith('click-connect-end'))).toHaveLength(1);
      expect(events.filter((e) => e === 'pane-click')).toHaveLength(1);
      const endState = JSON.parse(
        events.find((e) => e.startsWith('click-connect-end'))!.slice('click-connect-end '.length),
      );
      expect(endState).toMatchObject({
        isValid: null,
        toNode: null,
        toHandle: null,
        toPosition: null,
      });
      expect(endState).not.toHaveProperty('inProgress');

      // The next handle click starts a new connection instead of completing the cancelled one.
      fireEvent.click(target);
      expect(container.querySelectorAll('.wasm-flow__edge')).toHaveLength(0);
      expect(events.filter((e) => e === 'click-connect-start')).toHaveLength(2);
    });
  }

  it('panning does not cancel a pending click connection', async () => {
    const { container, events } = renderFixture();
    const source = container.querySelector('[data-nodeid="1"].source')!;
    const pane = container.querySelector('.wasm-flow__pane')!;
    const viewport = container.querySelector('.wasm-flow__viewport')!;

    fireEvent.click(source);
    expect(events.filter((e) => e === 'click-connect-start')).toHaveLength(1);

    const before = parseTransform(viewport);
    pointerDrag(pane, { x: 20, y: 20 }, { x: 80, y: 80 }, { steps: 4 });
    expect(parseTransform(viewport)).not.toEqual(before);

    await waitMs(0);
    fireEvent.click(container.querySelector('[data-nodeid="2"].target')!);
    expect(container.querySelectorAll('.wasm-flow__edge')).toHaveLength(1);
    expect(events.filter((e) => e === 'pane-click')).toHaveLength(0);
  });

  it('clicking another handle still completes a connection', () => {
    const { container, events } = renderFixture();
    fireEvent.click(container.querySelector('[data-nodeid="1"].source')!);
    expect(events.filter((e) => e === 'click-connect-start')).toHaveLength(1);
    fireEvent.click(container.querySelector('[data-nodeid="2"].target')!);

    expect(container.querySelectorAll('.wasm-flow__edge')).toHaveLength(1);
    expect(events.filter((e) => e.startsWith('click-connect-end'))).toHaveLength(1);
  });

  it('dragging a selection does not cancel a pending click connection', () => {
    const { container, events } = renderFixture({ selectionOnDrag: true });
    fireEvent.click(container.querySelector('[data-nodeid="1"].source')!);
    expect(events.filter((e) => e === 'click-connect-start')).toHaveLength(1);

    const pane = container.querySelector('.wasm-flow__pane')!;
    pointerDrag(pane, { x: 20, y: 20 }, { x: 80, y: 80 }, { steps: 4, release: false });
    expect(container.querySelector('.wasm-flow__selection')).toBeTruthy();
    act(() => {
      dispatchPointer(document, 'pointerup', { clientX: 100, clientY: 100, buttons: 0 });
    });
    expect(container.querySelector('.wasm-flow__selection')).toBeNull();

    fireEvent.click(container.querySelector('[data-nodeid="2"].target')!);
    expect(container.querySelectorAll('.wasm-flow__edge')).toHaveLength(1);
    expect(events.filter((e) => e === 'pane-click')).toHaveLength(0);
    expect(events.filter((e) => e.startsWith('click-connect-end'))).toHaveLength(1);
  });

  it('clicking a node does not cancel a pending click connection', () => {
    const { container, events } = renderFixture();
    fireEvent.click(container.querySelector('[data-nodeid="1"].source')!);
    expect(events.filter((e) => e === 'click-connect-start')).toHaveLength(1);

    fireEvent.click(container.querySelector('.wasm-flow__node[data-id="2"]')!);
    fireEvent.click(container.querySelector('[data-nodeid="2"].target')!);

    expect(container.querySelectorAll('.wasm-flow__edge')).toHaveLength(1);
    expect(events.filter((e) => e === 'click-connect-start')).toHaveLength(1);
  });

  it('dropping a dragged connection on the pane does not fire pane click', () => {
    const { container, events } = renderFixture();
    const source = container.querySelector('[data-nodeid="1"].source')!;
    const center = getCenter(source);

    pointerDrag(source, center, { x: 100 - center.x, y: 100 - center.y }, { steps: 4, release: false });
    expect(container.querySelector('.wasm-flow__connection')).toBeTruthy();
    act(() => {
      dispatchPointer(document, 'pointerup', { clientX: 100, clientY: 100, buttons: 0 });
    });
    expect(container.querySelector('.wasm-flow__connection')).toBeNull();

    fireEvent.click(container.querySelector('.wasm-flow__pane')!, { clientX: 20, clientY: 20 });
    expect(events.filter((e) => e === 'pane-click')).toHaveLength(1);
    expect(events.filter((e) => e.startsWith('click-connect-end'))).toHaveLength(0);
    expect(events.filter((e) => e === 'click-connect-start')).toHaveLength(0);
  });

  describe('handle with isConnectableEnd false', () => {
    it('stays clickable while it is the click connection source', () => {
      const { container, events } = renderFixture({ endDisabled: true });
      const source = container.querySelector('[data-nodeid="1"].source')!;

      fireEvent.click(source);
      expect(events.filter((e) => e === 'click-connect-start')).toHaveLength(1);
      expect(source.className).toContain('connectionindicator');

      // clicking the source handle again cancels the click connection
      fireEvent.click(source);
      expect(events.filter((e) => e.startsWith('click-connect-end'))).toHaveLength(1);
      expect(container.querySelectorAll('.wasm-flow__edge')).toHaveLength(0);

      fireEvent.click(source);
      expect(events.filter((e) => e === 'click-connect-start')).toHaveLength(2);
    });

    it('releasing a connection drag on it does not start a click connection', () => {
      const { container, events } = renderFixture({ endDisabled: true });
      const source = container.querySelector('[data-nodeid="1"].source')!;
      const center = getCenter(source);

      act(() => {
        dispatchPointer(source, 'pointerdown', { clientX: center.x, clientY: center.y, buttons: 1 });
        dispatchPointer(document, 'pointermove', {
          clientX: center.x + 80,
          clientY: center.y + 80,
          buttons: 1,
        });
      });
      expect(container.querySelector('.wasm-flow__connection')).toBeTruthy();
      act(() => {
        dispatchPointer(document, 'pointermove', {
          clientX: center.x,
          clientY: center.y,
          buttons: 1,
        });
        dispatchPointer(document, 'pointerup', {
          clientX: center.x,
          clientY: center.y,
          buttons: 0,
        });
        fireEvent.click(source, { clientX: center.x, clientY: center.y });
      });
      expect(container.querySelector('.wasm-flow__connection')).toBeNull();

      fireEvent.click(container.querySelector('.wasm-flow__pane')!, { clientX: 20, clientY: 20 });
      expect(events.filter((e) => e === 'pane-click')).toHaveLength(1);
      expect(events.filter((e) => e === 'click-connect-start')).toHaveLength(0);
      expect(events.filter((e) => e.startsWith('click-connect-end'))).toHaveLength(0);
    });
  });
});
