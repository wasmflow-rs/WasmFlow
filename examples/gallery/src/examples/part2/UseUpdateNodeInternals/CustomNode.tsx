import { memo, useMemo, useState, type CSSProperties, type FC } from 'react';
import { Handle, Position, useUpdateNodeInternals, type NodeProps } from '@wasmflow-rs/react';

const nodeStyles: CSSProperties = {
  padding: 10,
  border: '1px solid var(--border, #ddd)',
  borderRadius: 6,
  background: 'var(--surface, #fff)',
  color: 'var(--text, #111)',
  fontSize: 12,
};

const CustomNode: FC<NodeProps> = ({ id }) => {
  const [handleCount, setHandleCount] = useState(1);
  const updateNodeInternals = useUpdateNodeInternals();

  const handles = useMemo(
    () =>
      Array.from({ length: handleCount }, (_, i) => {
        const handleId = `handle-${i}`;
        return (
          <Handle
            key={handleId}
            type="source"
            position={Position.Right}
            id={handleId}
            style={{ top: 10 * i + 10 }}
          />
        );
      }),
    [handleCount],
  );

  return (
    <div style={nodeStyles}>
      <Handle type="target" position={Position.Left} />
      <div>output handle count: {handleCount}</div>
      <button
        type="button"
        className="btn"
        style={{ marginTop: 6 }}
        onClick={() => {
          setHandleCount((c) => c + 1);
          updateNodeInternals([id]);
        }}
      >
        add handle
      </button>
      {handles}
    </div>
  );
};

export default memo(CustomNode);
