import { useState } from 'react';
import { useIsomorphicLayoutEffect } from '../../hooks/useIsomorphicLayoutEffect';
import type { Queue, QueueItem } from './types';

function createQueue<T>(cb: () => void): Queue<T> {
  let queue: QueueItem<T>[] = [];

  return {
    get: () => queue,
    reset: () => {
      queue = [];
    },
    push: (item) => {
      queue.push(item);
      cb();
    },
  };
}

/**
 * Returns a synchronous batching queue flushed in a layout effect before the next paint.
 * Uses a monotonically incrementing BigInt serial to avoid React automatic-batching drops.
 */
export function useQueue<T>(runQueue: (items: QueueItem<T>[]) => void): Queue<T> {
  const [serial, setSerial] = useState(BigInt(0));
  const [queue] = useState(() => createQueue<T>(() => setSerial((n) => n + BigInt(1))));

  useIsomorphicLayoutEffect(() => {
    const queueItems = queue.get();
    if (queueItems.length) {
      queue.reset();
      runQueue(queueItems);
    }
  }, [serial]);

  return queue;
}
