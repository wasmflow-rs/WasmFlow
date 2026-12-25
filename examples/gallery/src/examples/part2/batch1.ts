import type { GalleryExample } from '../types';
import MeasurementRaceExample from './MeasurementRace';
import MiddlewaresExample from './Middlewares';
import MovingHandlesExample from './MovingHandles';
import MultiFlowsExample from './MultiFlows';
import MultiSetNodesExample from './MultiSetNodes';
import NodeResizerExample from './NodeResizer';
import NodeSelectionBugExample from './NodeSelectionBug';
import NodeToolbarExample from './NodeToolbar';
import NodeTypeChangeExample from './NodeTypeChange';
import NodeTypesObjectChangeExample from './NodeTypesObjectChange';
import OverviewExample from './Overview';
import ProviderExample from './Provider';

export const P2_BATCH1: GalleryExample[] = [
  {
    id: 'MeasurementRace',
    title: 'Measurement Race',
    category: 'Advanced & Stress',
    description:
      'Reproduces a race between pending StoreUpdater setNodes calls and node measurement/handleBounds delivery.',
    component: MeasurementRaceExample,
  },
  {
    id: 'Middlewares',
    title: 'Middlewares',
    category: 'Hooks & State',
    description:
      'Registers experimental_useOnNodesChangeMiddleware extent clamps alongside queued setNodes and updateNode calls.',
    component: MiddlewaresExample,
  },
  {
    id: 'MovingHandles',
    title: 'Moving Handles',
    category: 'Nodes & Subflows',
    description:
      'Translates target handles during active connection drags while polling useUpdateNodeInternals.',
    component: MovingHandlesExample,
  },
  {
    id: 'MultiFlows',
    title: 'Multi Flows',
    category: 'Advanced & Stress',
    description: 'Renders two independent WasmFlowProvider instances side by side.',
    component: MultiFlowsExample,
  },
  {
    id: 'MultiSetNodes',
    title: 'Multi Set Nodes',
    category: 'Advanced & Stress',
    description:
      'Stress-tests 100 nodes with batched setNodes, updateNodeData, and updateEdge calls.',
    component: MultiSetNodesExample,
  },
  {
    id: 'NodeResizer',
    title: 'Node Resizer',
    category: 'Nodes & Subflows',
    description:
      'Showcases NodeResizer and NodeResizeControl with min/max bounds, aspect ratio, parent extents, expandParent, custom icons, and fixed extents.',
    component: NodeResizerExample,
  },
  {
    id: 'NodeSelectionBug',
    title: 'Node Selection Bug',
    category: 'Interactions & Selection',
    description:
      'Adds pre-selected nodes after marquee selection to verify prior selection state clears properly.',
    component: NodeSelectionBugExample,
  },
  {
    id: 'NodeToolbar',
    title: 'Node Toolbar',
    category: 'Nodes & Subflows',
    description:
      'Displays NodeToolbar across all positions and alignments plus a multi-selection toolbar.',
    component: NodeToolbarExample,
  },
  {
    id: 'NodeTypeChange',
    title: 'Node Type Change',
    category: 'Nodes & Subflows',
    description: 'Toggles a node type dynamically between output and default.',
    component: NodeTypeChangeExample,
  },
  {
    id: 'NodeTypesObjectChange',
    title: 'Node Types Object Change',
    category: 'Nodes & Subflows',
    description: 'Swaps the nodeTypes object reference at runtime between two component maps.',
    component: NodeTypesObjectChangeExample,
  },
  {
    id: 'Overview',
    title: 'Overview',
    category: 'Core',
    description:
      'Full-featured overview with built-in node/edge types, snapping, non-deletable elements, event handlers, MiniMap, Controls, and Background.',
    component: OverviewExample,
  },
  {
    id: 'Provider',
    title: 'Provider',
    category: 'Hooks & State',
    description:
      'Reads viewport and node positions and selects all nodes from a sibling Sidebar outside WasmFlow.',
    component: ProviderExample,
  },
];
