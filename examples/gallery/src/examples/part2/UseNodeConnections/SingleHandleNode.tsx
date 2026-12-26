import { memo, useCallback, useEffect, type FC } from 'react';
import {
  Handle,
  Position,
  useNodeConnections,
  type HandleProps,
  type NodeConnection,
  type NodeProps,
} from '@wasmflow-rs/react';

function CustomHandle({ nodeId, ...handleProps }: HandleProps & { nodeId: string }) {
  const onConnect = useCallback(
    (connections: NodeConnection[]) => {
      console.log('onConnect handler, node id:', nodeId, connections);
    },
    [nodeId],
  );

  const onDisconnect = useCallback(
    (connections: NodeConnection[]) => {
      console.log('onDisconnect handler, node id:', nodeId, connections);
    },
    [nodeId],
  );

  const connections = useNodeConnections({
    handleType: handleProps.type,
    handleId: handleProps.id,
    onConnect,
    onDisconnect,
  });

  useEffect(() => {
    console.log('useEffect, node id:', nodeId, handleProps.type, connections);
  }, [connections, nodeId, handleProps.type]);

  return <Handle {...handleProps} />;
}

const SingleHandleNode: FC<NodeProps> = ({ id }) => {
  return (
    <div style={{ background: '#333', color: '#fff', padding: 10, fontSize: 12, borderRadius: 10 }}>
      <CustomHandle nodeId={id} type="target" position={Position.Left} />
      <div>node {id}</div>
      <CustomHandle nodeId={id} type="source" position={Position.Right} />
    </div>
  );
};

export default memo(SingleHandleNode);
