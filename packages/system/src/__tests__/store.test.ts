import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import type { CoordinateExtent, InternalNodeUpdate, NodeBase, NodeLookup, NodeOrigin, ParentLookup } from '../types';
import { adoptUserNodes, initWasmSync, updateNodeInternals } from '../index';

beforeAll(() => {
  initWasmSync(readFileSync(resolve(import.meta.dirname, '../../pkg/wasmflow_wasm_bg.wasm')));
});

function setup(nodes: NodeBase[], options?: Parameters<typeof adoptUserNodes>[3]) {
  const nodeLookup: NodeLookup = new Map();
  const parentLookup: ParentLookup = new Map();
  adoptUserNodes(nodes, nodeLookup, parentLookup, options);
  return nodeLookup;
}

describe('adoptUserNodes', () => {
  it('builds the node lookup', () => {
    const nodeLookup = setup([
      { id: '1', data: { label: 'node' }, position: { x: 250, y: 5 }, measured: { width: 100, height: 50 } },
    ]);

    expect(nodeLookup.size).toBe(1);
    expect(nodeLookup.get('1')).toHaveProperty('internals');
  });

  it('calculates positionAbsolute with nodeOrigin', () => {
    const nodeLookup = setup(
      [{ id: '1', data: { label: 'node' }, position: { x: 250, y: 5 }, measured: { width: 100, height: 50 } }],
      { nodeOrigin: [0.5, 0.5] },
    );

    expect(nodeLookup.get('1')?.internals.positionAbsolute).toEqual({ x: 250 - 100 / 2, y: 5 - 50 / 2 });
  });

  it('calculates positionAbsolute with nodeExtent', () => {
    const nodeExtent: CoordinateExtent = [
      [0, 0],
      [100, 100],
    ];
    const nodeLookup = setup(
      [{ id: '1', data: { label: 'node' }, position: { x: 500, y: 500 }, measured: { width: 50, height: 25 } }],
      { nodeExtent },
    );

    expect(nodeLookup.get('1')?.internals.positionAbsolute).toEqual({ x: 100 - 50, y: 100 - 25 });
  });

  it('calculates positionAbsolute for a sub flow', () => {
    const nodeLookup = setup([
      { id: '1', data: { label: 'node' }, position: { x: 100, y: 100 }, measured: { width: 100, height: 50 } },
      {
        id: '2',
        data: { label: 'child' },
        position: { x: 0, y: 0 },
        measured: { width: 100, height: 50 },
        parentId: '1',
      },
    ]);

    expect(nodeLookup.size).toBe(2);
    expect(nodeLookup.get('2')?.internals.positionAbsolute).toEqual({ x: 100, y: 100 });
  });

  it('calculates positionAbsolute for a sub flow with nodeOrigin', () => {
    const nodeOrigin: NodeOrigin = [0.5, 0.5];
    const nodeLookup = setup(
      [
        { id: '1', data: { label: 'node' }, position: { x: 100, y: 100 }, measured: { width: 100, height: 50 } },
        {
          id: '2',
          data: { label: 'child' },
          position: { x: 0, y: 0 },
          measured: { width: 100, height: 50 },
          parentId: '1',
        },
      ],
      { nodeOrigin },
    );

    const expectedParent = { x: 100 - 100 * 0.5, y: 100 - 50 * 0.5 };
    expect(nodeLookup.get('1')?.internals.positionAbsolute).toEqual(expectedParent);
    expect(nodeLookup.get('2')?.internals.positionAbsolute).toEqual({
      x: 0 - 100 * 0.5 + expectedParent.x,
      y: 0 - 50 * 0.5 + expectedParent.y,
    });
  });

  it('calculates positionAbsolute for a sub flow with nodeExtent', () => {
    const nodeExtent: CoordinateExtent = [
      [0, 0],
      [200, 200],
    ];
    const nodeLookup = setup(
      [
        { id: 'a', data: { label: 'node' }, position: { x: 500, y: 500 }, measured: { width: 100, height: 50 } },
        { id: 'b', data: { label: 'node' }, position: { x: 0, y: 0 }, measured: { width: 100, height: 50 } },
        {
          id: 'c',
          data: { label: 'child' },
          position: { x: 1000, y: 1000 },
          measured: { width: 100, height: 50 },
          parentId: 'a',
        },
      ],
      { nodeExtent },
    );

    expect(nodeLookup.get('a')?.internals.positionAbsolute).toEqual({ x: 200 - 100, y: 200 - 50 });
    expect(nodeLookup.get('b')?.internals.positionAbsolute).toEqual({ x: 0, y: 0 });
    expect(nodeLookup.get('c')?.internals.positionAbsolute).toEqual({ x: 200 - 100, y: 200 - 50 });
  });

  it('clears isParent when children detach and resets measured on changed node', () => {
    const parent: NodeBase = { id: 'p', data: {}, position: { x: 0, y: 0 }, measured: { width: 200, height: 200 } };
    const child: NodeBase = { id: 'c', data: {}, position: { x: 10, y: 10 }, parentId: 'p', measured: { width: 50, height: 50 } };
    const nodeLookup: NodeLookup = new Map();
    const parentLookup: ParentLookup = new Map();

    adoptUserNodes([parent, child], nodeLookup, parentLookup);
    expect(nodeLookup.get('p')?.internals.isParent).toBe(true);

    adoptUserNodes([parent], nodeLookup, parentLookup);
    expect(nodeLookup.get('p')?.internals.isParent).toBe(false);

    const changedParent: NodeBase = { id: 'p', data: { changed: true }, position: { x: 0, y: 0 } };
    const res = adoptUserNodes([changedParent], nodeLookup, parentLookup);
    expect(nodeLookup.get('p')?.measured.width).toBeUndefined();
    expect(res.nodesInitialized).toBe(false);
  });

  it('assigns rootParentIndex and elevated z-index in zIndexMode auto for out-of-order subflows', () => {
    const nodes: NodeBase[] = [
      { id: 'c1', data: {}, position: { x: 10, y: 20 }, parentId: 'p1', measured: { width: 40, height: 20 } },
      { id: 'p1', data: {}, position: { x: 100, y: 100 }, measured: { width: 200, height: 200 } },
      { id: 'p2', data: {}, position: { x: 400, y: 100 }, measured: { width: 200, height: 200 } },
      { id: 'c2', data: {}, position: { x: 5, y: 5 }, parentId: 'p2', measured: { width: 40, height: 20 } },
    ];
    const nodeLookup = setup(nodes, { zIndexMode: 'auto' });

    const p1 = nodeLookup.get('p1')!;
    const c1 = nodeLookup.get('c1')!;
    const p2 = nodeLookup.get('p2')!;
    const c2 = nodeLookup.get('c2')!;

    expect(p1.internals.isParent).toBe(true);
    expect(p1.internals.rootParentIndex).toBe(1);
    expect(p1.internals.z).toBe(10);
    expect(c1.internals.positionAbsolute).toEqual({ x: 110, y: 120 });
    expect(c1.internals.z).toBe(11);

    expect(p2.internals.isParent).toBe(true);
    expect(p2.internals.rootParentIndex).toBe(2);
    expect(p2.internals.z).toBe(20);
    expect(c2.internals.positionAbsolute).toEqual({ x: 405, y: 105 });
    expect(c2.internals.z).toBe(21);
  });
});

describe('updateNodeInternals', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  function stubDom() {
    vi.stubGlobal('window', {
      getComputedStyle: () => ({ transform: 'matrix(1, 0, 0, 1, 0, 0)' }),
      DOMMatrixReadOnly: class {
        m22 = 1;
      },
    });

    const domNode = { querySelector: () => ({}) } as unknown as HTMLElement;
    const nodeElement = (width: number, height: number) =>
      ({
        offsetWidth: width,
        offsetHeight: height,
        getBoundingClientRect: () => ({ x: 0, y: 0, width, height }),
        querySelectorAll: () => [],
      }) as unknown as HTMLDivElement;

    return { domNode, nodeElement };
  }

  it('does not crash when a node parent is absent from nodeLookup', () => {
    const { domNode, nodeElement } = stubDom();
    const nodeLookup: NodeLookup = new Map();
    const parentLookup: ParentLookup = new Map();

    adoptUserNodes(
      [
        { id: 'parent', data: { label: 'parent' }, position: { x: 0, y: 0 }, measured: { width: 200, height: 200 } },
        {
          id: 'child',
          data: { label: 'child' },
          position: { x: 0, y: 0 },
          parentId: 'parent',
          extent: 'parent',
          measured: { width: 50, height: 50 },
        },
      ],
      nodeLookup,
      parentLookup,
    );
    nodeLookup.delete('parent');
    vi.spyOn(console, 'warn').mockImplementation(() => {});

    const updates = new Map<string, InternalNodeUpdate>([
      ['child', { id: 'child', nodeElement: nodeElement(50, 50), force: true }],
    ]);

    expect(() => updateNodeInternals(updates, nodeLookup, parentLookup, domNode, [0, 0])).not.toThrow();
  });
});
