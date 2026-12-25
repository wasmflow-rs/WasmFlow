import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import type { EdgeBase } from '../../types';
import { addEdge, initWasmSync, reconnectEdge } from '../../index';

beforeAll(() => {
  initWasmSync(readFileSync(resolve(import.meta.dirname, '../../../pkg/wasmflow_wasm_bg.wasm')));
});

const edges: EdgeBase[] = [
  { id: 'e1-2', source: '1', target: '2', animated: true },
  { id: 'e1-3', source: '1', target: '3' },
  { id: 'e2-3', source: '2', target: '3' },
];

describe('addEdge', () => {
  it('adds an edge', () => {
    const newEdge: EdgeBase = { id: 'new-edge-1-4', source: '1', target: '4' };

    expect(addEdge(newEdge, edges)).toEqual([...edges, newEdge]);
  });

  it('does not add an edge for an existing connection', () => {
    const newEdge: EdgeBase = { id: 'new-edge-2-3', source: '2', target: '3' };

    expect(addEdge(newEdge, edges)).toBe(edges);
  });

  it('reports an error and returns the edges unchanged when source or target is missing', () => {
    const onError = vi.fn();
    const invalidEdge = { id: 'invalid', source: '', target: '3' };

    expect(addEdge(invalidEdge, edges, { onError })).toBe(edges);
    expect(onError).toHaveBeenCalledWith('006', "Can't create edge. An edge needs a source and a target.");
  });

  it('supports custom getEdgeId and strips null handles', () => {
    const next = addEdge(
      { source: '1', target: '4', sourceHandle: null, targetHandle: null },
      edges,
      { getEdgeId: (c) => `custom-${c.source}-${c.target}` },
    );
    expect(next[3].id).toBe('custom-1-4');
    expect('sourceHandle' in next[3]).toBe(false);
    expect('targetHandle' in next[3]).toBe(false);
  });
});

describe('reconnectEdge', () => {
  it('supports custom getEdgeId and preserves reference on missing edge', () => {
    const next = reconnectEdge(
      edges[0],
      { source: '1', target: '4', sourceHandle: null, targetHandle: null },
      edges,
      { getEdgeId: (c) => `rec-${c.source}-${c.target}` },
    );
    expect(next.find((e) => e.id === 'rec-1-4')).toBeDefined();

    const onError = vi.fn();
    const missing = { id: 'missing', source: '1', target: '2' };
    expect(
      reconnectEdge(missing, { source: '1', target: '4', sourceHandle: null, targetHandle: null }, edges, { onError }),
    ).toBe(edges);
    expect(onError).toHaveBeenCalledWith('007', 'The old edge with id=missing does not exist.');
  });
});
