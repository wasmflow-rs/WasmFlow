import { memo, useEffect } from 'react';
import {
  Handle,
  Position,
  useNodeConnections,
  useNodesData,
  useReactFlow,
  type NodeProps,
} from '@wasmflow-rs/react';
import type { MyNode, UppercaseNodeType } from '.';

function UppercaseNode({ id }: NodeProps<UppercaseNodeType>) {
  const { updateNodeData } = useReactFlow();
  const connections = useNodeConnections({
    handleType: 'target',
  });
  const nodesData = useNodesData<MyNode>(connections[0]?.source ?? '');

  useEffect(() => {
    const text =
      nodesData?.type === 'text' ? String(nodesData.data.text ?? '').toUpperCase() : '';
    updateNodeData(id, { text });
  }, [id, nodesData, updateNodeData]);

  return (
    <div style={{ background: '#eee', color: '#222', padding: 10, fontSize: 12, borderRadius: 10 }}>
      <Handle type="target" position={Position.Left} isConnectable={connections.length === 0} />
      <div>uppercase transform</div>
      <Handle type="source" position={Position.Right} />
    </div>
  );
}

export default memo(UppercaseNode);
