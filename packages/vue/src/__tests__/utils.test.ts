// @vitest-environment jsdom
import { beforeAll, describe, expect, it, vi } from 'vitest';
import {
  addEdge,
  clamp,
  connectionExists,
  connectionLineProps,
  defaultEdgeTypes,
  defaultNodeTypes,
  edgeProps,
  ErrorCode,
  getBezierEdgeCenter,
  getBezierPath,
  getBoundsOfBoxes,
  getBoundsOfRects,
  getEdgeCenter,
  getNodesInside,
  getSimpleBezierPath,
  getSmoothStepPath,
  getStepPath,
  getStraightPath,
  isEdge,
  isErrorOfType,
  isInternalNode,
  isInternalNodeBase,
  isNode,
  MiniMapSlotsKey,
  nodeProps,
  Position,
  reconnectEdge,
  ResizeControlVariant,
  Slots,
  VueFlowError,
  type Edge,
  type InternalNode,
  type Node,
} from '../index';
import { ensureWasm } from './helpers';

beforeAll(() => {
  ensureWasm();
});

describe('@wasmflow-rs/vue utils & exports', () => {
  it('exposes runtime ResizeControlVariant, default types, and prop factories', () => {
    expect(ResizeControlVariant.Line).toBe('line');
    expect(ResizeControlVariant.Handle).toBe('handle');
    expect(Object.keys(defaultNodeTypes).sort()).toEqual(['default', 'group', 'input', 'output']);
    expect(Object.keys(defaultEdgeTypes).sort()).toEqual(['default', 'simplebezier', 'smoothstep', 'step', 'straight']);
    expect(Slots).toBe(MiniMapSlotsKey);
    expect(nodeProps()).toHaveProperty('id');
    expect(nodeProps()).toHaveProperty('positionAbsoluteX');
    expect(edgeProps()).toHaveProperty('sourceX');
    expect(edgeProps()).toHaveProperty('targetY');
    expect(connectionLineProps()).toHaveProperty('connectionLineType');
  });

  it('handles addEdge, reconnectEdge, connectionExists, and type guards', () => {
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const e1: Edge = { id: 'e1-2', source: '1', target: '2' };
    const next = addEdge({ source: '2', target: '3', sourceHandle: null, targetHandle: null }, [e1]);
    expect(next).toHaveLength(2);
    expect(connectionExists({ source: '2', target: '3', sourceHandle: null, targetHandle: null }, next)).toBe(true);

    const dup = addEdge({ source: '1', target: '2', sourceHandle: null, targetHandle: null }, next);
    expect(dup).toHaveLength(2);

    const reconnected = reconnectEdge(e1, { source: '1', target: '3', sourceHandle: null, targetHandle: null }, [e1]);
    expect(reconnected[0].target).toBe('3');

    const node: Node = { id: 'n1', position: { x: 0, y: 0 }, data: {} };
    const internal: InternalNode = {
      ...node,
      measured: { width: 100, height: 40 },
      internals: { positionAbsolute: { x: 0, y: 0 }, z: 0, isParent: false, userNode: node },
    };

    expect(isNode(node)).toBe(true);
    expect(isNode(e1)).toBe(false);
    expect(isEdge(e1)).toBe(true);
    expect(isEdge(node)).toBe(false);
    expect(isInternalNode(internal)).toBe(true);
    expect(isInternalNodeBase(internal)).toBe(true);
    expect(isInternalNode(node)).toBe(false);
    warnSpy.mockRestore();
  });

  it('constructs and discriminates VueFlowError', () => {
    const err = new VueFlowError(ErrorCode.NODE_NOT_FOUND, 'abc');
    expect(err.name).toBe('VueFlowError');
    expect(err.message).toContain('abc');
    expect(isErrorOfType(err, ErrorCode.NODE_NOT_FOUND)).toBe(true);
    expect(isErrorOfType(err, ErrorCode.EDGE_NOT_FOUND)).toBe(false);
  });

  it('computes edge paths and geometry helpers via WASM', () => {
    const args = {
      sourceX: 0,
      sourceY: 0,
      sourcePosition: Position.Bottom,
      targetX: 100,
      targetY: 100,
      targetPosition: Position.Top,
    };
    expect(getBezierPath(args)[0]).toMatch(/^M/);
    expect(getSimpleBezierPath(args)[0]).toMatch(/^M/);
    expect(getSmoothStepPath(args)[0]).toMatch(/^M/);
    expect(getStepPath(args)[0]).toMatch(/^M/);
    expect(getStraightPath({ sourceX: 0, sourceY: 0, targetX: 100, targetY: 100 })[0]).toBe('M 0,0L 100,100');
    expect(getEdgeCenter({ sourceX: 0, sourceY: 0, targetX: 100, targetY: 50 })).toEqual([50, 25, 50, 25]);
    expect(
      getBezierEdgeCenter({
        sourceX: 0,
        sourceY: 0,
        targetX: 100,
        targetY: 100,
        sourceControlX: 0,
        sourceControlY: 50,
        targetControlX: 100,
        targetControlY: 50,
      })[0],
    ).toBeCloseTo(50);

    expect(clamp(5, 0, 3)).toBe(3);
    expect(getBoundsOfBoxes({ x: 0, y: 0, x2: 10, y2: 10 }, { x: 5, y: -5, x2: 20, y2: 5 })).toEqual({
      x: 0,
      y: -5,
      x2: 20,
      y2: 10,
    });
    expect(getBoundsOfRects({ x: 0, y: 0, width: 10, height: 10 }, { x: 5, y: 5, width: 20, height: 10 })).toEqual({
      x: 0,
      y: 0,
      width: 25,
      height: 15,
    });

    const n1: InternalNode = {
      id: 'n1',
      position: { x: 10, y: 10 },
      data: {},
      measured: { width: 50, height: 50 },
      internals: { positionAbsolute: { x: 10, y: 10 }, z: 0, isParent: false, userNode: { id: 'n1', position: { x: 10, y: 10 }, data: {} } },
    };
    expect(getNodesInside([n1], { x: 0, y: 0, width: 100, height: 100 }, [0, 0, 1], false, true)).toHaveLength(1);
    expect(getNodesInside([n1], { x: 200, y: 200, width: 50, height: 50 }, [0, 0, 1], true, true)).toHaveLength(0);
  });
});
