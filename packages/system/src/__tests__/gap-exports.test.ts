import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import {
  applyEdgeChange,
  ConnectionMode,
  getEdgePosition,
  getHandlePosition,
  initialConnection,
  initWasmSync,
  isEdgeVisible,
  isLeftClickPan,
  Position,
  XY_RESIZER_HANDLE_POSITIONS,
  XY_RESIZER_LINE_POSITIONS,
  type EdgeBase,
  type HandleBounds,
  type InternalNodeBase,
} from '../index';

beforeAll(() => {
  const bytes = readFileSync(resolve(import.meta.dirname, '../../pkg/wasmflow_wasm_bg.wasm'));
  initWasmSync(bytes);
});

const symMarker = Symbol('react.transitional.element');

function makeInternalNode(
  id: string,
  x: number,
  y: number,
  width: number,
  height: number,
  handleBounds?: { source: HandleBounds[] | null; target: HandleBounds[] | null },
): InternalNodeBase {
  return {
    id,
    position: { x, y },
    data: { label: { $$typeof: symMarker, type: 'span' } },
    measured: { width, height },
    internals: {
      positionAbsolute: { x, y },
      z: 0,
      isParent: false,
      handleBounds,
    },
  };
}

describe('gap parity exports (@wasmflow-rs/system)', () => {
  it('exports resizer position constants and initialConnection', () => {
    expect(XY_RESIZER_HANDLE_POSITIONS).toEqual([
      'top-left',
      'top-right',
      'bottom-left',
      'bottom-right',
    ]);
    expect(XY_RESIZER_LINE_POSITIONS).toEqual(['top', 'right', 'bottom', 'left']);
    expect(initialConnection).toEqual({
      inProgress: false,
      isValid: null,
      from: null,
      fromHandle: null,
      fromPosition: null,
      fromNode: null,
      to: null,
      toHandle: null,
      toPosition: null,
      toNode: null,
      pointer: null,
    });
  });

  it('evaluates isLeftClickPan accurately', () => {
    expect(isLeftClickPan(true)).toBe(true);
    expect(isLeftClickPan(false)).toBe(false);
    expect(isLeftClickPan([0, 2])).toBe(true);
    expect(isLeftClickPan([1, 2])).toBe(false);
    expect(isLeftClickPan([])).toBe(false);
  });

  it('mutates single edges via applyEdgeChange', () => {
    const edge: EdgeBase = { id: 'e1', source: 'a', target: 'b', data: { count: 1 } };
    applyEdgeChange(edge, { id: 'e1', type: 'select', selected: true });
    expect(edge.selected).toBe(true);

    applyEdgeChange(edge, { id: 'e1', type: 'update', item: { animated: true } });
    expect(edge.animated).toBe(true);

    applyEdgeChange(edge, { id: 'e1', type: 'data', data: { extra: true } });
    expect(edge.data).toEqual({ count: 1, extra: true });

    applyEdgeChange(edge, { id: 'e1', type: 'data', data: { replaced: true }, replace: true });
    expect(edge.data).toEqual({ replaced: true });
  });

  it('computes getHandlePosition via WASM and handles Symbol payloads safely', () => {
    const node = makeInternalNode('n1', 100, 200, 120, 60);
    const handle: HandleBounds = {
      id: 'out',
      nodeId: 'n1',
      x: 55,
      y: 54,
      width: 10,
      height: 10,
      position: Position.Bottom,
      type: 'source',
    };
    expect(getHandlePosition(node, handle)).toEqual({ x: 160, y: 264 });
    expect(getHandlePosition(node, handle, Position.Top, true)).toEqual({ x: 160, y: 259 });
    expect(getHandlePosition(node, null, Position.Right)).toEqual({ x: 220, y: 230 });
    expect(getHandlePosition(node, null)).toEqual({ x: 100, y: 230 });
  });

  it('resolves getEdgePosition in strict/loose modes, handles uninitialized nodes, and emits error 008', () => {
    const srcHandle: HandleBounds = {
      id: 's1',
      nodeId: 'a',
      x: 100,
      y: 20,
      width: 10,
      height: 10,
      position: Position.Right,
      type: 'source',
    };
    const tgtHandle: HandleBounds = {
      id: 't1',
      nodeId: 'b',
      x: 0,
      y: 20,
      width: 10,
      height: 10,
      position: Position.Left,
      type: 'target',
    };
    const srcOnlyHandle: HandleBounds = {
      id: 's2',
      nodeId: 'c',
      x: 0,
      y: 20,
      width: 10,
      height: 10,
      position: Position.Left,
      type: 'source',
    };

    const a = makeInternalNode('a', 0, 0, 100, 50, { source: [srcHandle], target: null });
    const b = makeInternalNode('b', 200, 0, 100, 50, { source: null, target: [tgtHandle] });
    const c = makeInternalNode('c', 200, 0, 100, 50, { source: [srcOnlyHandle], target: null });
    const uninit = makeInternalNode('u', 0, 0, 0, 0);

    expect(
      getEdgePosition({
        id: 'e-uninit',
        sourceNode: uninit,
        sourceHandle: null,
        targetNode: b,
        targetHandle: null,
        connectionMode: ConnectionMode.Strict,
      }),
    ).toBeNull();

    expect(
      getEdgePosition({
        id: 'e-ab',
        sourceNode: a,
        sourceHandle: 's1',
        targetNode: b,
        targetHandle: 't1',
        connectionMode: ConnectionMode.Strict,
      }),
    ).toEqual({
      sourceX: 110,
      sourceY: 25,
      targetX: 200,
      targetY: 25,
      sourcePosition: Position.Right,
      targetPosition: Position.Left,
    });

    const onError = vi.fn();
    expect(
      getEdgePosition({
        id: 'e-ac-strict',
        sourceNode: a,
        sourceHandle: 's1',
        targetNode: c,
        targetHandle: 's2',
        connectionMode: ConnectionMode.Strict,
        onError,
      }),
    ).toBeNull();
    expect(onError).toHaveBeenCalledWith('008', expect.stringContaining('e-ac-strict'));

    expect(
      getEdgePosition({
        id: 'e-ac-loose',
        sourceNode: a,
        sourceHandle: 's1',
        targetNode: c,
        targetHandle: 's2',
        connectionMode: ConnectionMode.Loose,
      }),
    ).toEqual({
      sourceX: 110,
      sourceY: 25,
      targetX: 200,
      targetY: 25,
      sourcePosition: Position.Right,
      targetPosition: Position.Left,
    });
  });

  it('computes isEdgeVisible via WASM and handles Symbol payloads safely', () => {
    const a = makeInternalNode('a', 10, 10, 100, 40);
    const b = makeInternalNode('b', 200, 100, 100, 40);
    const farA = makeInternalNode('fa', 2000, 2000, 100, 40);
    const farB = makeInternalNode('fb', 2200, 2200, 100, 40);

    expect(
      isEdgeVisible({ sourceNode: a, targetNode: b, width: 800, height: 600, transform: [0, 0, 1] }),
    ).toBe(true);
    expect(
      isEdgeVisible({
        sourceNode: farA,
        targetNode: farB,
        width: 800,
        height: 600,
        transform: [0, 0, 1],
      }),
    ).toBe(false);
    expect(
      isEdgeVisible({
        sourceNode: farA,
        targetNode: farB,
        width: 800,
        height: 600,
        transform: [-2000, -2000, 1],
      }),
    ).toBe(true);
  });
});
