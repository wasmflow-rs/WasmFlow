import { forwardRef, type JSX, type PropsWithoutRef, type Ref, type RefAttributes } from 'react';
import {
  areSetsEqual,
  createDevWarn,
  errorMessages,
  getElementsData,
  getNodeDimensions,
  isEdgeBase,
  isNodeBase,
  nodeHasDimensions,
  shallowElementData,
  withResolvers,
} from '@wasmflow-rs/system';
import type { Edge, InternalNode, Node } from '../types';

export {
  areSetsEqual,
  createDevWarn,
  errorMessages,
  getElementsData,
  getNodeDimensions,
  nodeHasDimensions,
  shallowElementData,
  withResolvers,
};

/**
 * Type guard checking whether an unknown value is a usable `Node`.
 */
export const isNode = <NodeType extends Node = Node>(element: unknown): element is NodeType =>
  isNodeBase<NodeType>(element);

/**
 * Type guard checking whether an unknown value is a usable `Edge`.
 */
export const isEdge = <EdgeType extends Edge = Edge>(element: unknown): element is EdgeType =>
  isEdgeBase<EdgeType>(element);

export function fixedForwardRef<T, P = Record<string, never>>(
  render: (props: PropsWithoutRef<P>, ref: Ref<T>) => JSX.Element | null,
): (props: P & RefAttributes<T>) => JSX.Element | null {
  return forwardRef(render) as unknown as (props: P & RefAttributes<T>) => JSX.Element | null;
}

export function shallow<T>(objA: T, objB: T): boolean {
  if (Object.is(objA, objB)) {
    return true;
  }
  if (typeof objA !== 'object' || objA === null || typeof objB !== 'object' || objB === null) {
    return false;
  }
  if (objA instanceof Map && objB instanceof Map) {
    if (objA.size !== objB.size) {
      return false;
    }
    for (const [key, value] of objA) {
      if (!objB.has(key) || !Object.is(value, objB.get(key))) {
        return false;
      }
    }
    return true;
  }
  if (objA instanceof Set && objB instanceof Set) {
    if (objA.size !== objB.size) {
      return false;
    }
    for (const value of objA) {
      if (!objB.has(value)) {
        return false;
      }
    }
    return true;
  }
  const keysA = Object.keys(objA);
  if (keysA.length !== Object.keys(objB).length) {
    return false;
  }
  for (const keyA of keysA) {
    if (
      !Object.prototype.hasOwnProperty.call(objB, keyA) ||
      !Object.is(objA[keyA as keyof T], objB[keyA as keyof T])
    ) {
      return false;
    }
  }
  return true;
}

export type ElementDataSnapshot<T extends { id: string; type?: string; data?: unknown }> = Pick<
  T,
  'id' | 'type' | 'data'
>;

export function getNodeInlineStyleDimensions<NodeType extends Node = Node>(
  node: InternalNode<NodeType>,
): {
  width: number | string | undefined;
  height: number | string | undefined;
} {
  if (node.internals.handleBounds === undefined) {
    return {
      width: node.width ?? node.initialWidth ?? node.style?.width,
      height: node.height ?? node.initialHeight ?? node.style?.height,
    };
  }
  return {
    width: node.width ?? node.style?.width,
    height: node.height ?? node.style?.height,
  };
}
