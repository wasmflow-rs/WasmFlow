import { memo, useCallback, type CSSProperties, type Dispatch, type FC, type SetStateAction } from 'react';
import {
  useWasmFlow,
  type Edge,
  type Node,
  type ReactFlowJsonObject,
} from '@wasmflow-rs/react';

const flowKey = 'wasmflow-save-restore-flow';
const memoryStorage = new Map<string, string>();

const storage = {
  async setItem(key: string, value: ReactFlowJsonObject): Promise<void> {
    const serialized = JSON.stringify(value);
    try {
      window.localStorage.setItem(key, serialized);
    } catch {
      memoryStorage.set(key, serialized);
    }
  },
  async getItem(key: string): Promise<ReactFlowJsonObject | null> {
    let raw: string | null = null;
    try {
      raw = window.localStorage.getItem(key);
    } catch {
      raw = memoryStorage.get(key) ?? null;
    }
    if (raw === null) {
      raw = memoryStorage.get(key) ?? null;
    }
    if (!raw) {
      return null;
    }
    try {
      return JSON.parse(raw) as ReactFlowJsonObject;
    } catch {
      return null;
    }
  },
};

const getNodeId = () => `randomnode_${+new Date()}`;

const controlsStyle: CSSProperties = {
  position: 'absolute',
  right: 10,
  top: 10,
  zIndex: 4,
  fontSize: 12,
};

const buttonStyle: CSSProperties = {
  marginLeft: 5,
};

type ControlsProps = {
  setNodes: Dispatch<SetStateAction<Node[]>>;
  setEdges: Dispatch<SetStateAction<Edge[]>>;
};

const Controls: FC<ControlsProps> = ({ setNodes, setEdges }) => {
  const { setViewport, toObject } = useWasmFlow();

  const onSave = useCallback(() => {
    const flow = toObject();
    void storage.setItem(flowKey, flow);
  }, [toObject]);

  const onRestore = useCallback(() => {
    const restoreFlow = async () => {
      const flow = await storage.getItem(flowKey);

      if (flow) {
        const { x, y, zoom } = flow.viewport;

        setNodes(flow.nodes || []);
        setEdges(flow.edges || []);
        void setViewport({ x, y, zoom: zoom || 1 });
      }
    };

    void restoreFlow();
  }, [setNodes, setEdges, setViewport]);

  const onAdd = useCallback(() => {
    const newNode: Node = {
      id: `random_node-${getNodeId()}`,
      data: { label: 'Added node' },
      position: {
        x: Math.random() * 400,
        y: Math.random() * 300,
      },
    };
    setNodes((nds) => nds.concat(newNode));
  }, [setNodes]);

  return (
    <div style={controlsStyle}>
      <button type="button" style={buttonStyle} onClick={onSave}>
        save
      </button>
      <button type="button" style={buttonStyle} onClick={onRestore}>
        restore
      </button>
      <button type="button" style={buttonStyle} onClick={onAdd}>
        add node
      </button>
    </div>
  );
};

export default memo(Controls);
