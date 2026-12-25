// @vitest-environment jsdom
import { memo, useRef, useState } from 'react';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { useEdgesData, WasmFlow, type Edge } from '../../index';
import {
  ensureWasmInit,
  installBrowserMocks,
  makeEdge,
  makeNode,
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

const EdgeDataObserver = memo(function EdgeDataObserver() {
  const renders = useRef(0);
  renders.current += 1;
  const edgeData = useEdgesData('a-b');
  const edgesData = useEdgesData(['a-b', 'b-c']);
  const missingEdgeData = useEdgesData('does-not-exist');
  return (
    <>
      <div data-testid="data-renders">{renders.current}</div>
      <div data-testid="edge-data">{String((edgeData?.data as { value?: number })?.value ?? '')}</div>
      <div data-testid="edges-data">
        {edgesData.map((e) => `${e.id}:${String((e.data as { value?: number })?.value ?? '')}`).join(',')}
      </div>
      <div data-testid="missing-edge-data">{String(missingEdgeData)}</div>
    </>
  );
});

describe('e2e parity: edges-data-hooks', () => {
  it('skips selection renders but updates for changed data', () => {
    function App() {
      const [edges, setEdges] = useState<Edge[]>([
        makeEdge('a-b', 'a', 'b', { data: { value: 0 } }),
        makeEdge('b-c', 'b', 'c', { data: {} }),
      ]);
      return (
        <>
          <button
            type="button"
            onClick={() =>
              setEdges((prev) =>
                prev.map((e) => (e.id === 'a-b' ? { ...e, selected: true } : e)),
              )
            }
          >
            Select observed edge
          </button>
          <button
            type="button"
            onClick={() =>
              setEdges((prev) =>
                prev.map((e) =>
                  e.id === 'a-b'
                    ? { ...e, data: { value: Number((e.data as { value?: number })?.value ?? 0) + 1 } }
                    : e,
                ),
              )
            }
          >
            Increment observed data
          </button>
          <WasmFlow
            nodes={[makeNode('a', 0, 0), makeNode('b', 150, 0), makeNode('c', 300, 0)]}
            edges={edges}
          >
            <EdgeDataObserver />
          </WasmFlow>
        </>
      );
    }

    const { container } = render(<App />);
    expect(screen.getByTestId('edge-data').textContent).toBe('0');
    expect(screen.getByTestId('edges-data').textContent).toBe('a-b:0,b-c:');
    expect(container.querySelector('.wasm-flow__edge[data-id="a-b"]')).toBeTruthy();
    const renders = screen.getByTestId('data-renders').textContent;

    fireEvent.click(screen.getByRole('button', { name: 'Select observed edge' }));
    expect(container.querySelector('.wasm-flow__edge[data-id="a-b"]')?.getAttribute('class')).toMatch(
      /\bselected\b/,
    );
    expect(screen.getByTestId('data-renders').textContent).toBe(renders);

    fireEvent.click(screen.getByRole('button', { name: 'Increment observed data' }));
    expect(screen.getByTestId('edge-data').textContent).toBe('1');
    expect(screen.getByTestId('edges-data').textContent).toBe('a-b:1,b-c:');
  });

  it('returns null for an unknown edge id', () => {
    function Probe() {
      const missing = useEdgesData('missing');
      return <div data-testid="missing-edge-data">{String(missing)}</div>;
    }
    render(
      <WasmFlow nodes={[makeNode('a'), makeNode('b')]} edges={[makeEdge('a-b', 'a', 'b')]}>
        <Probe />
      </WasmFlow>,
    );
    expect(screen.getByTestId('missing-edge-data').textContent).toBe('null');
  });
});
