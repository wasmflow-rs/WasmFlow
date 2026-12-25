// @vitest-environment jsdom
import { memo, useRef, useState } from 'react';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import { useNodesData, WasmFlow, type Node } from '../../index';
import { ensureWasmInit, makeNode } from './helpers';

beforeAll(ensureWasmInit);
afterEach(cleanup);

const DataObserver = memo(function DataObserver() {
  const renders = useRef(0);
  renders.current += 1;
  const nodeData = useNodesData('a');
  const nodesData = useNodesData(['a', 'b']);
  const missingNodeData = useNodesData('');
  return (
    <>
      <div data-testid="data-renders">{renders.current}</div>
      <div data-testid="node-data">{String((nodeData?.data as { label?: string })?.label ?? '')}</div>
      <div data-testid="nodes-data">
        {nodesData.map((n) => `${n.id}:${String((n.data as { label?: string })?.label ?? '')}`).join(',')}
      </div>
      <div data-testid="source-node-data">{String(missingNodeData)}</div>
    </>
  );
});

describe('e2e parity: nodes-data-hooks', () => {
  it('skips position and selection renders but updates for changed data', () => {
    function App() {
      const [nodes, setNodes] = useState<Node[]>([
        makeNode('a', 10, 50, { data: { label: 'initial' } }),
        makeNode('b', 200, 50, { data: {} }),
      ]);
      return (
        <>
          <button
            type="button"
            onClick={() =>
              setNodes((prev) =>
                prev.map((n) => (n.id === 'a' ? { ...n, position: { x: 10, y: 150 } } : n)),
              )
            }
          >
            Move observed node
          </button>
          <button
            type="button"
            onClick={() =>
              setNodes((prev) => prev.map((n) => (n.id === 'a' ? { ...n, selected: true } : n)))
            }
          >
            Select observed node
          </button>
          <button
            type="button"
            onClick={() =>
              setNodes((prev) =>
                prev.map((n) => (n.id === 'a' ? { ...n, data: { label: 'updated' } } : n)),
              )
            }
          >
            Update observed data
          </button>
          <WasmFlow nodes={nodes} edges={[]}>
            <DataObserver />
          </WasmFlow>
        </>
      );
    }

    const { container } = render(<App />);
    expect(screen.getByTestId('node-data').textContent).toBe('initial');
    expect(screen.getByTestId('nodes-data').textContent).toBe('a:initial,b:');
    const renders = screen.getByTestId('data-renders').textContent;

    fireEvent.click(screen.getByRole('button', { name: 'Move observed node' }));
    const nodeA = container.querySelector('.wasm-flow__node[data-id="a"]') as HTMLElement;
    expect(nodeA.style.transform).toBe('translate(10px, 150px)');
    expect(screen.getByTestId('data-renders').textContent).toBe(renders);

    fireEvent.click(screen.getByRole('button', { name: 'Select observed node' }));
    expect(nodeA.className).toMatch(/\bselected\b/);
    expect(screen.getByTestId('data-renders').textContent).toBe(renders);

    fireEvent.click(screen.getByRole('button', { name: 'Update observed data' }));
    expect(screen.getByTestId('node-data').textContent).toBe('updated');
    expect(screen.getByTestId('nodes-data').textContent).toBe('a:updated,b:');
  });

  it('returns null when there is no node id to look up', () => {
    function Probe() {
      const missing = useNodesData('');
      return <div data-testid="source-node-data">{String(missing)}</div>;
    }
    render(
      <WasmFlow nodes={[makeNode('a', 0, 0, { data: { label: 'initial' } })]} edges={[]}>
        <Probe />
      </WasmFlow>,
    );
    expect(screen.getByTestId('source-node-data').textContent).toBe('null');
  });
});
