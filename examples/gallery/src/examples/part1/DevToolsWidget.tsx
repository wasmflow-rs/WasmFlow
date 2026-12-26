import { useEffect, useRef, useState, type ButtonHTMLAttributes, type Dispatch, type ReactNode, type SetStateAction } from 'react';
import {
  Panel,
  ViewportPortal,
  useNodes,
  useOptionsStore,
  useReactFlowStoreApi,
  type NodeChange,
  type OnNodesChange,
  type PanelPosition,
} from '@wasmflow-rs/react';

type ChangeInfoProps = {
  change: NodeChange;
};

function ChangeInfo({ change }: ChangeInfoProps) {
  const id = 'id' in change ? change.id : '-';
  const { type } = change;

  return (
    <div style={{ marginBottom: 4 }}>
      <div>node id: {id}</div>
      <div>
        {type === 'add' ? JSON.stringify(change.item, null, 2) : null}
        {type === 'dimensions' ? `${change.dimensions?.width ?? 0} × ${change.dimensions?.height ?? 0}` : null}
        {type === 'position' && change.position
          ? `position: ${change.position.x.toFixed(1)}, ${change.position.y.toFixed(1)}`
          : null}
        {type === 'remove' ? 'remove' : null}
        {type === 'replace' ? JSON.stringify(change.item, null, 2) : null}
        {type === 'select' ? (change.selected ? 'select' : 'unselect') : null}
      </div>
    </div>
  );
}

function ChangeLogger({ limit = 20 }: { limit?: number }) {
  const [changes, setChanges] = useState<NodeChange[]>([]);
  const origHandlerRef = useRef<OnNodesChange | null>(null);
  const onNodesChange = useOptionsStore((s) => s.onNodesChange);
  const { optionsStore } = useReactFlowStoreApi();

  useEffect(() => {
    if (!onNodesChange) {
      return;
    }
    const userOnNodesChange = onNodesChange;
    origHandlerRef.current = userOnNodesChange;

    const onNodesChangeLogger: OnNodesChange = (nextChanges) => {
      userOnNodesChange(nextChanges);
      setChanges((prev) => [...nextChanges.slice().reverse(), ...prev].slice(0, limit));
    };

    optionsStore.setState({ onNodesChange: onNodesChangeLogger });

    return () => {
      if (optionsStore.getState().onNodesChange === onNodesChangeLogger) {
        optionsStore.setState({ onNodesChange: origHandlerRef.current });
      }
    };
    // Re-attach only when limit or store changes; intentionally avoid looping on our wrapper.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [limit, optionsStore]);

  return (
    <div className="wf-p1-devtools-changelogger">
      <div className="wf-p1-devtools-title">Change Logger</div>
      {changes.length === 0 ? (
        <>no changes triggered</>
      ) : (
        changes.map((change, index) => <ChangeInfo key={index} change={change} />)
      )}
    </div>
  );
}

function NodeInspector() {
  const nodes = useNodes();

  return (
    <ViewportPortal>
      <div className="wf-p1-devtools-nodeinspector">
        {nodes.map((node) => {
          const x = node.position?.x ?? 0;
          const y = node.position?.y ?? 0;
          const width = node.measured?.width ?? node.width ?? 0;
          const height = node.measured?.height ?? node.height ?? 0;

          if (!width || !height) {
            return null;
          }

          return (
            <div
              key={node.id}
              className="wf-p1-devtools-nodeinfo"
              style={{
                position: 'absolute',
                transform: `translate(${x}px, ${y + height + 5}px)`,
                width: Math.max(width * 1.4, 150),
              }}
            >
              <div>id: {node.id}</div>
              <div>type: {node.type ?? 'default'}</div>
              <div>
                position: {x.toFixed(1)}, {y.toFixed(1)}
              </div>
              <div>
                dimensions: {Math.round(width)} × {Math.round(height)}
              </div>
              <div>data: {JSON.stringify(node.data)}</div>
            </div>
          );
        })}
      </div>
    </ViewportPortal>
  );
}

function DevToolButton({
  active,
  setActive,
  children,
  ...rest
}: {
  active: boolean;
  setActive: Dispatch<SetStateAction<boolean>>;
  children: ReactNode;
} & ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type="button"
      onClick={() => setActive((a) => !a)}
      className={active ? 'active' : ''}
      {...rest}
    >
      {children}
    </button>
  );
}

export function DevToolsWidget({ position = 'top-left' }: { position?: PanelPosition }) {
  const [nodeInspectorActive, setNodeInspectorActive] = useState(false);
  const [changeLoggerActive, setChangeLoggerActive] = useState(false);

  return (
    <div className="wf-p1-devtools">
      <Panel position={position}>
        <div className="wf-p1-devtools-buttons">
          <DevToolButton
            setActive={setNodeInspectorActive}
            active={nodeInspectorActive}
            title="Toggle Node Inspector"
          >
            Node Inspector
          </DevToolButton>
          <DevToolButton
            setActive={setChangeLoggerActive}
            active={changeLoggerActive}
            title="Toggle Change Logger"
          >
            Change Logger
          </DevToolButton>
        </div>
      </Panel>
      {changeLoggerActive && <ChangeLogger />}
      {nodeInspectorActive && <NodeInspector />}
    </div>
  );
}
