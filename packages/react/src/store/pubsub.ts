import type { ConnectionState, HandleType } from '@wasmflow-rs/system';

type Listener = () => void;
type ListenerMap = Map<string, Set<Listener>>;

export type HandleArgs = {
  nodeId: string;
  id?: string | null;
  type: HandleType;
};

function getHandleKey(handle: HandleArgs | null): string {
  if (!handle) {
    return '';
  }
  return `${handle.nodeId}-${handle.id ?? null}-${handle.type}`;
}

function sameHandle(a: HandleArgs | null, b: HandleArgs | null): boolean {
  return (
    a === b ||
    Boolean(a && b && a.nodeId === b.nodeId && (a.id ?? null) === (b.id ?? null) && a.type === b.type)
  );
}

/**
 * Fine-grained per-node, per-edge, and per-handle subscription hub matching
 * `@xyflow/react/src/store/pubsub.ts`.
 */
export class PubSub {
  private nodeListeners: ListenerMap = new Map();
  private edgeListeners: ListenerMap = new Map();
  private handleListeners: ListenerMap = new Map();

  subscribeToNode(id: string, onStoreChange: Listener): () => void {
    return this.subscribe(this.nodeListeners, id, onStoreChange);
  }

  subscribeToNodes(ids: readonly string[] | ReadonlySet<string>, onStoreChange: Listener): () => void {
    const unsubscribes = Array.from(new Set(ids), (id) => this.subscribeToNode(id, onStoreChange));
    return () => {
      for (const unsubscribe of unsubscribes) {
        unsubscribe();
      }
    };
  }

  publishNodes(ids: Set<string>): void {
    this.notify(this.nodeListeners, ids);
  }

  subscribeToEdge(id: string, onStoreChange: Listener): () => void {
    return this.subscribe(this.edgeListeners, id, onStoreChange);
  }

  subscribeToEdges(ids: readonly string[] | ReadonlySet<string>, onStoreChange: Listener): () => void {
    const unsubscribes = Array.from(new Set(ids), (id) => this.subscribeToEdge(id, onStoreChange));
    return () => {
      for (const unsubscribe of unsubscribes) {
        unsubscribe();
      }
    };
  }

  publishEdges(ids: Set<string>): void {
    this.notify(this.edgeListeners, ids);
  }

  subscribeToConnectionForHandle(handle: HandleArgs, onStoreChange: Listener): () => void {
    return this.subscribe(this.handleListeners, getHandleKey(handle), onStoreChange);
  }

  publishConnectionClickStart(): void {
    this.notifyAll(this.handleListeners);
  }

  publishConnection(previous: ConnectionState<any>, connection: ConnectionState<any>): void {
    if (!sameHandle(previous.fromHandle, connection.fromHandle)) {
      this.notifyAll(this.handleListeners);
      return;
    }

    const notifyHandles = new Set<string>();
    notifyHandles.add(getHandleKey(previous.fromHandle));
    notifyHandles.add(getHandleKey(previous.toHandle));
    notifyHandles.add(getHandleKey(connection.fromHandle));
    notifyHandles.add(getHandleKey(connection.toHandle));
    notifyHandles.delete('');
    this.notify(this.handleListeners, notifyHandles);
  }

  reset(): void {
    this.notifyAll(this.nodeListeners);
    this.notifyAll(this.edgeListeners);
    this.notifyAll(this.handleListeners);
  }

  private subscribe(listeners: ListenerMap, id: string, onStoreChange: Listener): () => void {
    let idListeners = listeners.get(id);
    if (!idListeners) {
      idListeners = new Set();
      listeners.set(id, idListeners);
    }
    idListeners.add(onStoreChange);

    return () => {
      idListeners.delete(onStoreChange);
      if (idListeners.size === 0) {
        listeners.delete(id);
      }
    };
  }

  private notify(listeners: ListenerMap, ids: Set<string>): void {
    for (const id of ids) {
      const idListeners = listeners.get(id);
      if (!idListeners) {
        continue;
      }
      for (const listener of idListeners) {
        listener();
      }
    }
  }

  private notifyAll(listeners: ListenerMap): void {
    for (const idListeners of listeners.values()) {
      for (const listener of idListeners) {
        listener();
      }
    }
  }
}
