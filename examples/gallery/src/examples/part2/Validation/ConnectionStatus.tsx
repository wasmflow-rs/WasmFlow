import { useConnection } from '@wasmflow-rs/react';

import './validation.css';

function ConnectionStatus() {
  const connection = useConnection();

  if (!connection.inProgress) {
    return null;
  }

  return (
    <div className="wf-p2-validation-status">
      <div>
        <strong>connection info</strong>
      </div>
      <div>position: {JSON.stringify(connection.to)}</div>
      <div>status: {String(connection.isValid)}</div>
      <div>from node id: {connection.fromNode.id}</div>
      <div>from handle type: {connection.fromHandle.type}</div>
      <div>to node id: {connection.toNode?.id ?? '—'}</div>
      <div>to handle type: {connection.toHandle?.type ?? '—'}</div>
    </div>
  );
}

export default ConnectionStatus;
