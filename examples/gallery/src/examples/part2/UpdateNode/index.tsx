import { useEffect, useState } from 'react';
import {
  WasmFlow,
  WasmFlowProvider,
  useEdgesState,
  useNodesState,
  useReactFlow,
  type Edge,
  type Node,
} from '@wasmflow-rs/react';

import './updatenode.css';

const initialNodes: Node[] = [
  { id: '1', data: { label: '-' }, position: { x: 100, y: 100 } },
  { id: '2', data: { label: 'Node 2' }, position: { x: 100, y: 200 } },
];

const initialEdges: Edge[] = [{ id: 'e1-2', source: '1', target: '2' }];

function UpdateNodeFlow({ colorMode }: { colorMode: 'light' | 'dark' }) {
  const [nodes, setNodes, onNodesChange] = useNodesState(initialNodes);
  const [edges, , onEdgesChange] = useEdgesState(initialEdges);
  const { updateNode } = useReactFlow();

  const [nodeName, setNodeName] = useState<string>('Node 1');
  const [nodeBg, setNodeBg] = useState<string>('#eee');
  const [nodeHidden, setNodeHidden] = useState<boolean>(false);

  useEffect(() => {
    setNodes((nds) =>
      nds.map((n) => {
        if (n.id === '1') {
          return {
            ...n,
            data: {
              ...n.data,
              label: nodeName,
            },
          };
        }

        return n;
      }),
    );
  }, [nodeName, setNodes]);

  useEffect(() => {
    setNodes((nds) =>
      nds.map((n) => {
        if (n.id === '1') {
          return {
            ...n,
            style: { ...n.style, backgroundColor: nodeBg },
          };
        }

        return n;
      }),
    );
  }, [nodeBg, setNodes]);

  useEffect(() => {
    setNodes((nds) =>
      nds.map((n) => {
        if (n.id === '1' || n.id === 'e1-2') {
          return {
            ...n,
            hidden: nodeHidden,
          };
        }

        return n;
      }),
    );
  }, [nodeHidden, setNodes]);

  return (
    <WasmFlow
      nodes={nodes}
      edges={edges}
      minZoom={0.2}
      maxZoom={4}
      colorMode={colorMode}
      onNodesChange={onNodesChange}
      onEdgesChange={onEdgesChange}
    >
      <div className="wf-p2-updatenode-controls">
        <label className="wf-p2-updatenode-label">label:</label>
        <input value={nodeName} onChange={(evt) => setNodeName(evt.target.value)} />

        <label className="wf-p2-updatenode-bg-label">background:</label>
        <input value={nodeBg} onChange={(evt) => setNodeBg(evt.target.value)} />

        <div className="wf-p2-updatenode-checkbox">
          <label>hidden:</label>
          <input
            type="checkbox"
            checked={nodeHidden}
            onChange={(evt) => setNodeHidden(evt.target.checked)}
          />
        </div>

        <button
          type="button"
          className="btn"
          onClick={() =>
            updateNode('1', (node) => ({
              position: { x: node.position.x + 10, y: node.position.y },
            }))
          }
        >
          update position
        </button>
      </div>
    </WasmFlow>
  );
}

export function UpdateNodeExample({ colorMode }: { colorMode: 'light' | 'dark' }) {
  return (
    <WasmFlowProvider>
      <UpdateNodeFlow colorMode={colorMode} />
    </WasmFlowProvider>
  );
}
