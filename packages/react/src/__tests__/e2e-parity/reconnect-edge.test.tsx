// @vitest-environment jsdom
import { beforeAll, describe, expect, it } from 'vitest';
import { reconnectEdge } from '../../index';
import { ensureWasmInit } from './helpers';

beforeAll(ensureWasmInit);

const oldEdge = {
  id: 'old-edge',
  source: 'a',
  target: 'b',
};

const nextConnection = {
  source: 'a',
  target: 'c',
  sourceHandle: null,
  targetHandle: null,
};

describe('e2e parity: reconnect-edge', () => {
  it('replaces the id when no options are passed', () => {
    const edges = reconnectEdge(oldEdge, nextConnection, [oldEdge]);
    expect(edges.map((edge) => edge.id)).toEqual(['xy-edge__a-c']);
  });

  it('keeps the id when shouldReplaceId is false', () => {
    const edges = reconnectEdge(oldEdge, nextConnection, [oldEdge], { shouldReplaceId: false });
    expect(edges.map((edge) => edge.id)).toEqual(['old-edge']);
    expect(edges[0]).toMatchObject({ source: 'a', target: 'c' });
  });

  it('replaces the id with getEdgeId when shouldReplaceId is omitted', () => {
    const edges = reconnectEdge(oldEdge, nextConnection, [oldEdge], {
      getEdgeId: (connection) => `custom-${connection.source}-${connection.target}`,
    });
    expect(edges.map((edge) => edge.id)).toEqual(['custom-a-c']);
  });

  it('replaces the id when only onError is passed', () => {
    const edges = reconnectEdge(oldEdge, nextConnection, [oldEdge], {
      onError: () => undefined,
    });
    expect(edges.map((edge) => edge.id)).toEqual(['xy-edge__a-c']);
  });
});
