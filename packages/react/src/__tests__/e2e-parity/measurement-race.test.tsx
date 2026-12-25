// @vitest-environment jsdom
import { useEffect, useRef, useState } from 'react';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import {
  Panel,
  ReactFlow,
  ReactFlowProvider,
  useNodesState,
  useNodesStore,
  useReactFlowStoreApi,
  type Node,
} from '../../index';
import { ensureWasmInit, flushFrames, installBrowserMocks, type BrowserMockHandle } from './helpers';

let mocks: BrowserMockHandle;
beforeAll(ensureWasmInit);
beforeEach(() => {
  mocks = installBrowserMocks();
});
afterEach(() => {
  cleanup();
  mocks.restore();
});

const edges = [{ id: 'a-b', source: 'a', target: 'b' }];

function MeasurementStatus() {
  const status = useNodesStore((state) => {
    const nodes = [...state.nodeLookup.values()];
    const measured = nodes.filter((node) => node.measured.width && node.measured.height).length;
    const ready = nodes.filter((node) => node.internals.handleBounds).length;
    return `${measured} measured, ${ready} ready`;
  });

  return <span data-testid="measurement-status">{status}</span>;
}

function MeasurementRaceFixture({ useGetState }: { useGetState?: boolean }) {
  const store = useReactFlowStoreApi();
  const [nodes, setNodes, onNodesChange] = useNodesState<Node>([]);
  const [races, setRaces] = useState(0);
  const staleNodes = useRef<Node[]>([]);
  const pendingRace = useRef(false);

  useEffect(
    () =>
      store.nodesStore.subscribe((state) => {
        const current = useGetState ? store.nodesStore.getState() : state;
        if (pendingRace.current && current.nodeLookup.get('a')?.internals.handleBounds) {
          pendingRace.current = false;
          store.optionsStore.getState().setNodes(staleNodes.current.map((node) => ({ ...node })));
          setRaces((count) => count + 1);
        }
      }),
    [store, useGetState],
  );

  const loadNodes = (explicitDimensions: boolean) => {
    staleNodes.current = ['a', 'b'].map((id, index) => ({
      id,
      data: { label: id.toUpperCase() },
      position: { x: 100 + index * 250, y: 100 + index * 150 },
      style: { width: 200, height: 40 },
      ...(explicitDimensions ? { width: 200, height: 40 } : {}),
    }));
    pendingRace.current = true;
    setNodes(staleNodes.current);
  };

  return (
    <ReactFlow nodes={nodes} edges={edges} onNodesChange={onNodesChange}>
      <Panel position="top-right">
        <button type="button" onClick={() => loadNodes(false)}>
          Load nodes
        </button>
        <button type="button" onClick={() => loadNodes(true)}>
          Load nodes with explicit dimensions
        </button>
        <button
          type="button"
          onClick={() => setNodes((current) => current.map(({ measured: _m, ...node }) => node))}
        >
          Reset measurements
        </button>
        <button
          type="button"
          onClick={() => setNodes((current) => current.map((node) => ({ ...node, hidden: !node.hidden })))}
        >
          Toggle hidden
        </button>
        <span data-testid="measurement-races">{races}</span>
        <MeasurementStatus />
      </Panel>
    </ReactFlow>
  );
}

describe('e2e parity: measurement-race', () => {
  for (const useGetState of [false, true]) {
    for (const explicitDimensions of [false, true]) {
      it(`recovers handle bounds with explicit dimensions=${explicitDimensions} (${useGetState ? 'getState' : 'upstream subscribe(state)'})`, async () => {
        const { container } = render(
          <ReactFlowProvider>
            <MeasurementRaceFixture useGetState={useGetState} />
          </ReactFlowProvider>,
        );

        const loadLabel = explicitDimensions
          ? 'Load nodes with explicit dimensions'
          : 'Load nodes';

        fireEvent.click(screen.getByRole('button', { name: loadLabel }));
        await flushFrames(3, 20);

        expect(screen.getByTestId('measurement-races').textContent).toBe('1');
        expect(screen.getByTestId('measurement-status').textContent).toBe('2 measured, 2 ready');
        expect(container.querySelectorAll('.wasm-flow__edge-path')).toHaveLength(1);

        fireEvent.click(screen.getByRole('button', { name: loadLabel }));
        await flushFrames(3, 20);

        expect(screen.getByTestId('measurement-races').textContent).toBe('2');
        expect(screen.getByTestId('measurement-status').textContent).toBe('2 measured, 2 ready');
        expect(container.querySelectorAll('.wasm-flow__edge-path')).toHaveLength(1);

        fireEvent.click(screen.getByRole('button', { name: 'Reset measurements' }));
        await flushFrames(3, 20);

        expect(screen.getByTestId('measurement-status').textContent).toBe('2 measured, 2 ready');
        expect(container.querySelectorAll('.wasm-flow__edge-path')).toHaveLength(1);

        fireEvent.click(screen.getByRole('button', { name: 'Toggle hidden' }));
        expect(container.querySelectorAll('.wasm-flow__node')).toHaveLength(0);
        expect(container.querySelectorAll('.wasm-flow__edge-path')).toHaveLength(0);

        fireEvent.click(screen.getByRole('button', { name: 'Toggle hidden' }));
        await flushFrames(3, 20);

        expect(container.querySelectorAll('.wasm-flow__node')).toHaveLength(2);
        expect(screen.getByTestId('measurement-status').textContent).toBe('2 measured, 2 ready');
        expect(container.querySelectorAll('.wasm-flow__edge-path')).toHaveLength(1);
      });
    }
  }
});
