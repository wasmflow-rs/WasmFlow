import { useEffect, useRef, type RefObject } from 'react';
import { useStoreApi } from '../contexts';
import type { InternalNode } from '../types';

/**
 * Handles shared `ResizeObserver` registration, automatic re-measurement when
 * `nodeType`, `sourcePosition`, `targetPosition`, or `measured` clears, and a
 * `MutationObserver` for dynamically added/removed/moved handles.
 */
export function useNodeObserver({
  node,
  nodeType,
  hasDimensions,
  resizeObserver,
}: {
  node: InternalNode;
  nodeType: string;
  hasDimensions: boolean;
  resizeObserver: ResizeObserver | null;
}): RefObject<HTMLDivElement | null> {
  const store = useStoreApi();
  const nodeRef = useRef<HTMLDivElement | null>(null);
  const observedNode = useRef<HTMLDivElement | null>(null);
  const prevSourcePosition = useRef(node.sourcePosition);
  const prevTargetPosition = useRef(node.targetPosition);
  const prevType = useRef(nodeType);
  const prevMeasuredWidth = useRef(node.measured.width);
  const prevMeasuredHeight = useRef(node.measured.height);
  const isInitialized = hasDimensions && Boolean(node.internals.handleBounds);

  // Observe node element and retry if controlled updates clear measured dimensions or handleBounds.
  useEffect(() => {
    const el = nodeRef.current;
    if (!el || node.hidden) {
      return;
    }

    const measuredCleared =
      (prevMeasuredWidth.current !== undefined && node.measured.width === undefined) ||
      (prevMeasuredHeight.current !== undefined && node.measured.height === undefined);
    prevMeasuredWidth.current = node.measured.width;
    prevMeasuredHeight.current = node.measured.height;

    const needsObserve = !isInitialized || observedNode.current !== el || measuredCleared;
    if (!needsObserve) {
      return;
    }

    if (resizeObserver) {
      if (observedNode.current && observedNode.current !== el) {
        resizeObserver.unobserve(observedNode.current);
      }
      if (observedNode.current !== el) {
        resizeObserver.observe(el);
        observedNode.current = el;
      } else {
        resizeObserver.unobserve(el);
        resizeObserver.observe(el);
      }
    }

    // Batch initial unmeasured mounts in NodeRenderer so onNodesChange receives one batch;
    // flush subsequent re-measurements immediately so controlled updates & spies stay synchronous.
    if (measuredCleared) {
      store.updateNodeInternals(
        new Map([[node.id, { id: node.id, nodeElement: el, force: true }]]),
      );
    } else if (!isInitialized) {
      if (!store.nodesStore.getState().nodesInitialized) {
        store.enqueueMeasurement({ id: node.id, nodeElement: el, force: true });
      } else {
        store.updateNodeInternals(
          new Map([[node.id, { id: node.id, nodeElement: el, force: true }]]),
        );
      }
    }
  }, [
    isInitialized,
    node.id,
    node.hidden,
    node.measured.width,
    node.measured.height,
    resizeObserver,
    store,
  ]);

  useEffect(() => {
    return () => {
      if (observedNode.current) {
        resizeObserver?.unobserve(observedNode.current);
        observedNode.current = null;
      }
    };
  }, [resizeObserver]);

  // Re-measure when node type, sourcePosition, or targetPosition changes programmatically.
  useEffect(() => {
    const el = nodeRef.current;
    if (!el) {
      return;
    }
    const typeChanged = prevType.current !== nodeType;
    const sourcePosChanged = prevSourcePosition.current !== node.sourcePosition;
    const targetPosChanged = prevTargetPosition.current !== node.targetPosition;

    if (typeChanged || sourcePosChanged || targetPosChanged) {
      prevType.current = nodeType;
      prevSourcePosition.current = node.sourcePosition;
      prevTargetPosition.current = node.targetPosition;

      store.updateNodeInternals(
        new Map([[node.id, { id: node.id, nodeElement: el, force: true }]]),
      );
    }
  }, [node.id, nodeType, node.sourcePosition, node.targetPosition, store]);

  // Watch for dynamic handle additions, removals, or position/style moves inside this node.
  useEffect(() => {
    const el = nodeRef.current;
    if (!el || node.hidden || typeof MutationObserver === 'undefined') {
      return;
    }

    const mo = new MutationObserver((mutations) => {
      let handleChanged = false;
      for (const m of mutations) {
        if (m.type === 'childList') {
          for (const added of m.addedNodes) {
            if (
              added instanceof Element &&
              (added.matches('.wasm-flow__handle') || added.querySelector('.wasm-flow__handle'))
            ) {
              handleChanged = true;
              break;
            }
          }
          if (handleChanged) {
            break;
          }
          for (const removed of m.removedNodes) {
            if (
              removed instanceof Element &&
              (removed.matches('.wasm-flow__handle') || removed.querySelector('.wasm-flow__handle'))
            ) {
              handleChanged = true;
              break;
            }
          }
          if (handleChanged) {
            break;
          }
        } else if (m.type === 'attributes') {
          const target = m.target;
          if (target instanceof Element && target.matches('.wasm-flow__handle')) {
            handleChanged = true;
            break;
          }
        }
      }

      if (handleChanged && nodeRef.current && !store.isDestroyed()) {
        store.updateNodeInternals(
          new Map([[node.id, { id: node.id, nodeElement: nodeRef.current, force: true }]]),
          { triggerFitView: false },
        );
      }
    });

    mo.observe(el, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['data-handlepos', 'data-handleid', 'style'],
    });

    return () => mo.disconnect();
  }, [node.id, node.hidden, store]);

  return nodeRef;
}
