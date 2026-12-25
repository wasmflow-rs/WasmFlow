// @vitest-environment jsdom
import { useState } from 'react';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { useOnViewportChange, WasmFlow } from '../../index';
import {
  dispatchWheel,
  ensureWasmInit,
  installBrowserMocks,
  makeNode,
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

describe('e2e parity: viewport-change-hooks', () => {
  function renderFixture() {
    let startCalls = 0;
    let changeCalls = 0;
    let endCalls = 0;

    function Listener() {
      useOnViewportChange({
        onStart: () => {
          startCalls += 1;
        },
        onChange: () => {
          changeCalls += 1;
        },
        onEnd: () => {
          endCalls += 1;
        },
      });
      return null;
    }

    function App() {
      const [mounted, setMounted] = useState(true);
      return (
        <>
          <button type="button" onClick={() => setMounted(false)}>
            Remove listener
          </button>
          <WasmFlow defaultNodes={[makeNode('a', 100, 100)]} defaultEdges={[]}>
            {mounted ? <Listener /> : null}
          </WasmFlow>
        </>
      );
    }

    const view = render(<App />);
    return {
      ...view,
      getCalls: () => [startCalls, changeCalls, endCalls],
    };
  }

  it('calls the handlers while the component is mounted', async () => {
    const { container, getCalls } = renderFixture();
    const pane = container.querySelector('.wasm-flow__pane')!;

    expect(getCalls()).toEqual([0, 0, 0]);
    dispatchWheel(pane, { deltaY: 100, clientX: 780, clientY: 580 });
    await waitMs(400);

    const [start, change, end] = getCalls();
    expect(start).toBeGreaterThan(0);
    expect(change).toBeGreaterThan(0);
    expect(end).toBeGreaterThan(0);
  });

  it('does not call the handlers after the component unmounts', async () => {
    const { container, getCalls } = renderFixture();
    const pane = container.querySelector('.wasm-flow__pane')!;

    dispatchWheel(pane, { deltaY: 100, clientX: 780, clientY: 580 });
    await waitMs(400);
    expect(getCalls()[2]).toBeGreaterThan(0);

    fireEvent.click(screen.getByRole('button', { name: 'Remove listener' }));
    const callsAfterUnmount = getCalls();

    dispatchWheel(pane, { deltaY: 100, clientX: 780, clientY: 580 });
    await waitMs(450);

    expect(getCalls()).toEqual(callsAfterUnmount);
  });
});
