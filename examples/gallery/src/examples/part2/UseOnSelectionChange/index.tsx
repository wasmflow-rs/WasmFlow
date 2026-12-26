import { useCallback, useState } from 'react';
import {
  Panel,
  WasmFlow,
  WasmFlowProvider,
  addEdge,
  useEdgesState,
  useNodesState,
  useOnSelectionChange,
  type Connection,
  type Edge,
  type Node,
} from '@wasmflow-rs/react';

const initialNodes: Node[] = [
  { id: '1', type: 'default', data: { label: 'Node 1' }, position: { x: 250, y: 5 } },
  { id: '2', type: 'default', data: { label: 'Node 2' }, position: { x: 250, y: 100 } },
];

const initialEdges: Edge[] = [{ id: 'e1-2', source: '1', target: '2' }];

function SelectionLogger({
  id,
  onLog,
}: {
  id: string;
  onLog: (entry: string) => void;
}) {
  const onChange = useCallback(
    ({ nodes, edges }: { nodes: Node[]; edges: Edge[] }) => {
      console.log(id, nodes, edges);
      onLog(
        `${id}: nodes=[${nodes.map((n) => n.id).join(', ')}] edges=[${edges.map((e) => e.id).join(', ')}]`,
      );
    },
    [id, onLog],
  );

  useOnSelectionChange({ onChange });

  return null;
}

function UseOnSelectionChangeFlow({ colorMode }: { colorMode: 'light' | 'dark' }) {
  const [nodes, , onNodesChange] = useNodesState(initialNodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState(initialEdges);
  const onConnect = useCallback(
    (params: Edge | Connection) => setEdges((els) => addEdge(params, els) as Edge[]),
    [setEdges],
  );
  const [elementsSelectable, setElementsSelectable] = useState<boolean>(true);
  const [secondLoggerActive, setSecondLoggerActive] = useState<boolean>(true);
  const [logs, setLogs] = useState<string[]>([]);

  const pushLog = useCallback((entry: string) => {
    setLogs((prev) => [entry, ...prev].slice(0, 6));
  }, []);

  return (
    <WasmFlow
      nodes={nodes}
      edges={edges}
      onNodesChange={onNodesChange}
      onEdgesChange={onEdgesChange}
      onConnect={onConnect}
      elementsSelectable={elementsSelectable}
      colorMode={colorMode}
    >
      <Panel position="top-left">
        <div className="hud-panel">
          <div className="hud-row">
            <button
              type="button"
              className="btn"
              onClick={() => setSecondLoggerActive((active) => !active)}
            >
              {secondLoggerActive ? 'Disable' : 'Enable'} Logger 2
            </button>
            <button
              type="button"
              className="btn"
              onClick={() => setElementsSelectable((s) => !s)}
            >
              toggle selectable ({String(elementsSelectable)})
            </button>
          </div>
          {logs.length > 0 && (
            <div style={{ fontSize: 11, fontFamily: 'monospace', color: 'var(--text-muted)' }}>
              {logs.map((line, i) => (
                <div key={i}>{line}</div>
              ))}
            </div>
          )}
        </div>
      </Panel>

      <SelectionLogger id="Logger 1" onLog={pushLog} />
      {secondLoggerActive && <SelectionLogger id="Logger 2" onLog={pushLog} />}
    </WasmFlow>
  );
}

export function UseOnSelectionChangeExample({ colorMode }: { colorMode: 'light' | 'dark' }) {
  return (
    <WasmFlowProvider>
      <UseOnSelectionChangeFlow colorMode={colorMode} />
    </WasmFlowProvider>
  );
}
