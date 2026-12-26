import { useCallback, useState } from 'react';
import { experimental_useOnNodesChangeMiddleware, type NodeChange } from '@wasmflow-rs/react';

export function RestrictExtent({
  label = 'Restrict Extent',
  minX = -Infinity,
  minY = -Infinity,
  maxX = Infinity,
  maxY = Infinity,
}: {
  label?: string;
  minX?: number;
  minY?: number;
  maxX?: number;
  maxY?: number;
}) {
  const [isEnabled, setIsEnabled] = useState(false);

  experimental_useOnNodesChangeMiddleware(
    useCallback(
      (changes: NodeChange[]) => {
        if (!isEnabled) return changes;
        return changes.map((change) => {
          if (change.type === 'position' && change.position) {
            return {
              ...change,
              position: {
                x: Math.min(Math.max(change.position.x, minX), maxX),
                y: Math.min(Math.max(change.position.y, minY), maxY),
              },
            };
          }
          if ((change.type === 'add' || change.type === 'replace') && change.item) {
            return {
              ...change,
              item: {
                ...change.item,
                position: {
                  x: Math.min(Math.max(change.item.position.x, minX), maxX),
                  y: Math.min(Math.max(change.item.position.y, minY), maxY),
                },
              },
            };
          }
          return change;
        });
      },
      [minX, minY, maxX, maxY, isEnabled],
    ),
  );

  return (
    <div>
      <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}>
        <input type="checkbox" checked={isEnabled} onChange={(e) => setIsEnabled(e.target.checked)} />
        {label}
      </label>
    </div>
  );
}
