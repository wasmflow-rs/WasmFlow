import {
  addEdge as addEdgeSystem,
  reconnectEdge as reconnectEdgeSystem,
  type Connection,
  type EdgeBase,
} from '@wasmflow-rs/system';
import type { AddEdgeOptions, Edge, ReconnectEdgeOptions } from '../types';
import { devWarn } from './log';

export function addEdge<EdgeType extends Edge | EdgeBase = Edge>(
  edgeParams: EdgeType | Connection,
  edges: EdgeType[],
  options: AddEdgeOptions = {},
): EdgeType[] {
  return addEdgeSystem(edgeParams as any, edges as any, {
    ...options,
    onError: options.onError ?? devWarn,
  }) as EdgeType[];
}

export function reconnectEdge<EdgeType extends Edge | EdgeBase = Edge>(
  oldEdge: EdgeType,
  newConnection: Connection,
  edges: EdgeType[],
  options: ReconnectEdgeOptions = { shouldReplaceId: true },
): EdgeType[] {
  return reconnectEdgeSystem(oldEdge as any, newConnection, edges as any, {
    ...options,
    onError: options.onError ?? devWarn,
  }) as EdgeType[];
}
