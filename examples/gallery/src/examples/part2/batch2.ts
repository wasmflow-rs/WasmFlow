import type { GalleryExample } from '../types';
import ReconnectEdge from './ReconnectEdge';
import ReduxExample from './Redux';
import RemountExample from './Remount';
import SaveRestore from './SaveRestore';
import SetNodesBatchingExample from './SetNodesBatching';
import ShadowDom from './ShadowDom';
import StressFlowProvider from './Stress';
import SubflowExample from './Subflow';
import SwitchFlow from './Switch';
import TouchDeviceFlow from './TouchDevice';
import UndirectionalExample from './Undirectional';

export const P2_BATCH2: GalleryExample[] = [
  {
    id: 'ReconnectEdge',
    title: 'Reconnect Edge',
    category: 'Edges & Routing',
    description: 'Reconnect edges from source, target, or either handle with snap-to-grid enabled.',
    component: ReconnectEdge,
  },
  {
    id: 'Redux',
    title: 'Redux State',
    category: 'Hooks & State',
    description: 'Manage nodes, edges, and selection through an external Redux-pattern store and context.',
    component: ReduxExample,
  },
  {
    id: 'Remount',
    title: 'Remount',
    category: 'Hooks & State',
    description: 'Remount the flow instance via key inside a persistent WasmFlowProvider.',
    component: RemountExample,
  },
  {
    id: 'SaveRestore',
    title: 'Save & Restore',
    category: 'Hooks & State',
    description: 'Persist and restore flow nodes, edges, and viewport via async localStorage with fallback.',
    component: SaveRestore,
  },
  {
    id: 'SetNodesBatching',
    title: 'Set Nodes Batching',
    category: 'Hooks & State',
    description: 'Queue multiple setNodes and updateNode calls in a single event handler batch.',
    component: SetNodesBatchingExample,
  },
  {
    id: 'ShadowDom',
    title: 'Shadow DOM',
    category: 'Advanced & Stress',
    description: 'Render WasmFlow inside an open ShadowRoot via createPortal with scoped styles.',
    component: ShadowDom,
  },
  {
    id: 'Stress',
    title: 'Stress Test',
    category: 'Advanced & Stress',
    description: '25×25 grid stress harness with FrameRecorder benchmarks and dynamic updates.',
    component: StressFlowProvider,
  },
  {
    id: 'Subflow',
    title: 'Subflows',
    category: 'Nodes & Subflows',
    description: 'Nested parent/child subflows with origins, extents, expandParent, and changeParent.',
    component: SubflowExample,
  },
  {
    id: 'Switch',
    title: 'Switch Flow',
    category: 'Hooks & State',
    description: 'Swap cleanly between two independent node and edge graphs.',
    component: SwitchFlow,
  },
  {
    id: 'TouchDevice',
    title: 'Touch Device',
    category: 'Interactions & Selection',
    description: 'Enlarged handles with click-connect animation scoped for touch interactions.',
    component: TouchDeviceFlow,
  },
  {
    id: 'Undirectional',
    title: 'Undirectional',
    category: 'Edges & Routing',
    description: 'Loose connection mode where every handle is a source; click the pane to add nodes.',
    component: UndirectionalExample,
  },
];
