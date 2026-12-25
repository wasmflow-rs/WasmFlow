import type { GalleryExample } from '../types';
import { P2_BATCH1 } from './batch1';
import { P2_BATCH2 } from './batch2';
import { UpdateNodeExample } from './UpdateNode';
import { UseConnectionExample } from './UseConnection';
import { UseKeyPressExample } from './UseKeyPress';
import { UseNodeConnectionsExample } from './UseNodeConnections';
import { UseNodesDataExample } from './UseNodesData';
import { UseNodesInitExample } from './UseNodesInit';
import { UseOnSelectionChangeExample } from './UseOnSelectionChange';
import { UseReactFlowExample } from './UseReactFlow';
import { UseUpdateNodeInternalsExample } from './UseUpdateNodeInternals';
import { ValidationExample } from './Validation';
import { ZIndexModeExample } from './ZIndexMode';

const P2_BATCH3: GalleryExample[] = [
  {
    id: 'UpdateNode',
    title: 'Update Node',
    category: 'Hooks & State',
    description: 'Dynamically update node label, background color, hidden flag, and position',
    component: UpdateNodeExample,
  },
  {
    id: 'UseConnection',
    title: 'useConnection',
    category: 'Hooks & State',
    description: 'Inspect live in-progress connection state via useConnection()',
    component: UseConnectionExample,
  },
  {
    id: 'UseKeyPress',
    title: 'useKeyPress',
    category: 'Hooks & State',
    description: 'Single-key, multi-selection, and combo shortcut detection with useKeyPress()',
    component: UseKeyPressExample,
  },
  {
    id: 'UseNodeConnections',
    title: 'useNodeConnections',
    category: 'Hooks & State',
    description: 'Per-handle connection subscriptions with onConnect & onDisconnect callbacks',
    component: UseNodeConnectionsExample,
  },
  {
    id: 'UseNodesData',
    title: 'useNodesData',
    category: 'Hooks & State',
    description: 'Reactive upstream node data propagation through text and uppercase transform nodes',
    component: UseNodesDataExample,
  },
  {
    id: 'UseNodesInit',
    title: 'useNodesInitialized',
    category: 'Hooks & State',
    description: 'Track measurement initialization across visible and hidden nodes',
    component: UseNodesInitExample,
  },
  {
    id: 'UseOnSelectionChange',
    title: 'useOnSelectionChange',
    category: 'Hooks & State',
    description: 'Multiple toggleable selection listeners via useOnSelectionChange()',
    component: UseOnSelectionChangeExample,
  },
  {
    id: 'UseReactFlow',
    title: 'useReactFlow',
    category: 'Hooks & State',
    description: 'Imperative instance helpers: zoom, fitView, setCenter, CRUD, and projection',
    component: UseReactFlowExample,
  },
  {
    id: 'UseUpdateNodeInternals',
    title: 'useUpdateNodeInternals',
    category: 'Hooks & State',
    description: 'Dynamically append handles and re-measure node internals on demand',
    component: UseUpdateNodeInternalsExample,
  },
  {
    id: 'Validation',
    title: 'Validation',
    category: 'Interactions & Selection',
    description: 'Connection validation rules, handle state CSS indicators, and live status overlay',
    component: ValidationExample,
  },
  {
    id: 'ZIndexMode',
    title: 'ZIndex Mode',
    category: 'Nodes & Subflows',
    description: 'Compare manual, basic, and auto z-index layering across nested subflow groups',
    component: ZIndexModeExample,
  },
];

export const PART2_EXAMPLES: GalleryExample[] = [...P2_BATCH1, ...P2_BATCH2, ...P2_BATCH3];
