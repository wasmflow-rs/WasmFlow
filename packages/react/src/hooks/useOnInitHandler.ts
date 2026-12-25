import { useEffect, useRef } from 'react';
import type { Edge, Node, OnInit } from '../types';

/**
 * Fires `onInit` once the viewport controller is initialized.
 */
export function useOnInitHandler<NodeType extends Node = Node, EdgeType extends Edge = Edge>(
  onInit: OnInit<NodeType, EdgeType> | undefined,
  instance: Parameters<OnInit<NodeType, EdgeType>>[0],
): void {
  const isInitialized = useRef(false);

  useEffect(() => {
    if (!isInitialized.current && instance.viewportInitialized && onInit) {
      const timer = setTimeout(() => {
        if (!isInitialized.current) {
          isInitialized.current = true;
          onInit(instance);
        }
      }, 1);
      return () => clearTimeout(timer);
    }
  }, [onInit, instance, instance.viewportInitialized]);
}
