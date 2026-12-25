import type { ConnectionLookup, HandleType, NodeConnection } from '../types';
import { getWasm, isWasmInitialized } from '../wasm';

/**
 * Returns the key under which the connections of a node are stored in the connection lookup.
 */
export function getConnectionLookupKey(
  nodeId: string,
  handleType?: HandleType | null,
  handleId?: string | null,
): string {
  if (isWasmInitialized()) {
    return getWasm().getConnectionLookupKey(
      nodeId,
      handleType ?? undefined,
      handleId ?? undefined,
    );
  }
  if (!handleType) {
    return nodeId;
  }

  return handleId ? `${nodeId}-${handleType}-${handleId}` : `${nodeId}-${handleType}`;
}

/**
 * Returns the connections of a node, optionally filtered by handle type and handle id.
 */
export function getConnectionsFromLookup(
  connectionLookup: ConnectionLookup,
  {
    nodeId,
    type,
    handleId,
  }: {
    nodeId: string;
    type?: HandleType | null;
    handleId?: string | null;
  },
): NodeConnection[] {
  return Array.from(connectionLookup.get(getConnectionLookupKey(nodeId, type, handleId))?.values() ?? []);
}

/**
 * Checks whether two connection maps contain the exact same entry references.
 */
export function areConnectionMapsEqual(
  a?: Map<string, NodeConnection>,
  b?: Map<string, NodeConnection>,
): boolean {
  if (a === b) {
    return true;
  }

  if (!a || !b || a.size !== b.size) {
    return false;
  }

  if (!a.size && !b.size) {
    return true;
  }

  for (const [key, connection] of a) {
    if (b.get(key) !== connection) {
      return false;
    }
  }

  return true;
}

function isSameConnection(a: NodeConnection, b?: NodeConnection): boolean {
  return (
    a === b ||
    (Boolean(b) &&
      a.edgeId === b!.edgeId &&
      a.source === b!.source &&
      a.target === b!.target &&
      a.sourceHandle == b!.sourceHandle &&
      a.targetHandle == b!.targetHandle)
  );
}

/**
 * Invokes `cb` with all connections present in `a` that differ from or are missing in `b`.
 */
export function handleConnectionChange(
  a: Map<string, NodeConnection>,
  b: Map<string, NodeConnection>,
  cb?: (diff: NodeConnection[]) => void,
): void {
  if (!cb) {
    return;
  }

  const diff: NodeConnection[] = [];

  a.forEach((connection, key) => {
    if (!isSameConnection(connection, b?.get(key))) {
      diff.push(connection);
    }
  });

  if (diff.length) {
    cb(diff);
  }
}

export function getConnectionStatus(isValid: boolean | null): 'valid' | 'invalid' | null {
  if (isWasmInitialized()) {
    return getWasm().getConnectionStatus(isValid) as 'valid' | 'invalid' | null;
  }
  return isValid === null ? null : isValid ? 'valid' : 'invalid';
}
