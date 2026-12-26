import { memo, useState } from 'react';
import { Handle, Position, useReactFlow, type NodeProps } from '@wasmflow-rs/react';
import type { TextNodeType } from '.';

function TextNode({ id, data }: NodeProps<TextNodeType>) {
  const { updateNodeData } = useReactFlow();
  const [text, setText] = useState(data.text);

  const updateText = (next: string) => {
    setText(next);
    updateNodeData(id, { text: next });
  };

  return (
    <div style={{ background: '#eee', color: '#222', padding: 10, fontSize: 12, borderRadius: 10 }}>
      <div>node {id}</div>
      <div style={{ marginTop: 5 }}>
        <label style={{ fontSize: 12 }}>useState + updateNodeData</label>
        <input
          onChange={(evt) => updateText(evt.target.value)}
          value={text}
          style={{ display: 'block' }}
        />

        <label style={{ fontSize: 12 }}>updateNodeData</label>
        <input
          onChange={(evt) => updateNodeData(id, { text: evt.target.value })}
          value={data.text}
          style={{ display: 'block' }}
        />
      </div>
      <Handle type="source" position={Position.Right} />
    </div>
  );
}

export default memo(TextNode);
