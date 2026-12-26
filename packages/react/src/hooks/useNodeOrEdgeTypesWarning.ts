import { useEffect, useRef } from 'react';
import { errorMessages } from '@wasmflow-rs/system';
import { useStoreApi } from '../contexts';
import type { EdgeTypes, NodeTypes } from '../types';

const emptyTypes = {};

/**
 * Warns in development when `nodeTypes` or `edgeTypes` is recreated on every render.
 */
export function useNodeOrEdgeTypesWarning(nodeOrEdgeTypes?: NodeTypes): void;
export function useNodeOrEdgeTypesWarning(nodeOrEdgeTypes?: EdgeTypes): void;
export function useNodeOrEdgeTypesWarning(
  nodeOrEdgeTypes: NodeTypes | EdgeTypes = emptyTypes,
): void {
  const typesRef = useRef(nodeOrEdgeTypes);
  const { optionsStore } = useStoreApi();

  useEffect(() => {
    const isDev =
      typeof process !== 'undefined' && process.env && process.env.NODE_ENV === 'development';
    if (!isDev) {
      return;
    }
    const usedKeys = new Set([...Object.keys(typesRef.current), ...Object.keys(nodeOrEdgeTypes)]);
    for (const key of usedKeys) {
      if (typesRef.current[key] !== nodeOrEdgeTypes[key]) {
        optionsStore.getState().onError?.('002', errorMessages.error002());
        break;
      }
    }
    typesRef.current = nodeOrEdgeTypes;
  }, [nodeOrEdgeTypes, optionsStore]);
}
