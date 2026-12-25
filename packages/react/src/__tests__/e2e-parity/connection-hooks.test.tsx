// @vitest-environment jsdom
import { useCallback, useState } from 'react';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import {
  useNodeConnections,
  WasmFlow,
  type Edge,
  type NodeConnection,
} from '../../index';
import { ensureWasmInit, makeEdge, makeNode } from './helpers';

beforeAll(ensureWasmInit);
afterEach(cleanup);

describe('e2e parity: connection-hooks', () => {
  it('reports added and removed connections, including the last connection', () => {
    function Observer() {
      const [events, setEvents] = useState<string[]>([]);
      const onConnect = useCallback((cs: NodeConnection[]) => {
        setEvents((prev) => [...prev, ...cs.map((c) => `connect:${c.source}${c.target}`)]);
      }, []);
      const onDisconnect = useCallback((cs: NodeConnection[]) => {
        setEvents((prev) => [...prev, ...cs.map((c) => `disconnect:${c.source}${c.target}`)]);
      }, []);
      const conns = useNodeConnections({
        id: 'a',
        handleType: 'source',
        onConnect,
        onDisconnect,
      });
      return (
        <>
          <div data-testid="connections">{conns.map((c) => `${c.source}${c.target}`).join(',')}</div>
          <div data-testid="connection-events">{events.join(',')}</div>
        </>
      );
    }

    function App() {
      const [edges, setEdges] = useState<Edge[]>([makeEdge('ab', 'a', 'b')]);
      return (
        <>
          <button
            type="button"
            onClick={() => setEdges((prev) => [...prev, makeEdge('ac', 'a', 'c')])}
          >
            Add connection
          </button>
          <button
            type="button"
            onClick={() => setEdges((prev) => prev.filter((e) => e.id !== 'ab'))}
          >
            Remove connection
          </button>
          <button type="button" onClick={() => setEdges([])}>
            Remove all connections
          </button>
          <WasmFlow
            nodes={[makeNode('a', 0, 0), makeNode('b', 150, 0), makeNode('c', 150, 100)]}
            edges={edges}
          >
            <Observer />
          </WasmFlow>
        </>
      );
    }

    render(<App />);
    expect(screen.getByTestId('connections').textContent).toBe('ab');

    fireEvent.click(screen.getByRole('button', { name: 'Add connection' }));
    expect(screen.getByTestId('connections').textContent).toBe('ab,ac');
    expect(screen.getByTestId('connection-events').textContent).toBe('connect:ac');

    fireEvent.click(screen.getByRole('button', { name: 'Remove connection' }));
    expect(screen.getByTestId('connections').textContent).toBe('ac');
    expect(screen.getByTestId('connection-events').textContent).toBe('connect:ac,disconnect:ab');

    fireEvent.click(screen.getByRole('button', { name: 'Remove all connections' }));
    expect(screen.getByTestId('connections').textContent).toBe('');
    expect(screen.getByTestId('connection-events').textContent).toBe(
      'connect:ac,disconnect:ab,disconnect:ac',
    );
  });
});
