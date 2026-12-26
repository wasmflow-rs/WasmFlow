import type { GalleryCategory, GalleryExample } from './types';

// Core (5)
import OverviewExample from './core/overview/OverviewExample.svelte';
import ColorModeExample from './core/ColorModeExample.svelte';
import ResetExample from './core/ResetExample.svelte';
import TwoWayViewportExample from './core/two-way-viewport/TwoWayViewportExample.svelte';
import UnmountExample from './core/unmount/UnmountExample.svelte';

// Edges & Routing (5)
import EdgesExample from './edges/edges/EdgesExample.svelte';
import EdgeToolbarExample from './edges/edge-toolbar/EdgeToolbarExample.svelte';
import CustomConnectionLineExample from './edges/custom-connection-line/CustomConnectionLineExample.svelte';
import ValidationExample from './edges/ValidationExample.svelte';
import HandleConnectExample from './edges/handle-connect/HandleConnectExample.svelte';

// Nodes & Subflows (7)
import CustomNodeExample from './nodes/customnode/CustomNodeExample.svelte';
import DetachedHandleExample from './nodes/detached-handle/DetachedHandleExample.svelte';
import NodeResizerExample from './nodes/node-resizer/NodeResizerExample.svelte';
import NodeToolbarExample from './nodes/node-toolbar/NodeToolbarExample.svelte';
import SubflowsExample from './nodes/subflows/SubflowsExample.svelte';
import DagreExample from './nodes/dagre/DagreExample.svelte';
import CustomMiniMapExample from './nodes/custom-minimap/CustomMiniMapExample.svelte';

// Interactions & Selection (6)
import A11yExample from './interactions/A11yExample.svelte';
import DragNDropExample from './interactions/drag-n-drop/DragNDropExample.svelte';
import DragThresholdExample from './interactions/DragThresholdExample.svelte';
import FigmaExample from './interactions/FigmaExample.svelte';
import InteractionExample from './interactions/InteractionExample.svelte';
import KeyHandlerExample from './interactions/KeyHandlerExample.svelte';

// Hooks & State (5)
import UseSvelteFlowExample from './hooks/usesvelteflow/UseSvelteFlowExample.svelte';
import UseNodesDataExample from './hooks/usenodesdata/UseNodesDataExample.svelte';
import UseUpdateNodeInternalsExample from './hooks/useupdatenodeinternals/UseUpdateNodeInternalsExample.svelte';
import SetNodesBatchingExample from './hooks/setnodes-batching/SetNodesBatchingExample.svelte';
import AddNodeOnDropExample from './hooks/add-node-on-drop/AddNodeOnDropExample.svelte';

// Advanced & Stress (3)
import IntersectionsExample from './advanced/intersections/IntersectionsExample.svelte';
import ShadowDomExample from './advanced/shadow-dom/ShadowDomExample.svelte';
import StressExample from './advanced/StressExample.svelte';

export const CATEGORY_ORDER: GalleryCategory[] = [
  'Core',
  'Edges & Routing',
  'Nodes & Subflows',
  'Interactions & Selection',
  'Hooks & State',
  'Advanced & Stress',
];

export const ALL_EXAMPLES: GalleryExample[] = [
  // Core (5)
  {
    id: 'overview',
    title: 'Overview',
    category: 'Core',
    description: 'Full feature showcase: custom nodes, drag handles, custom edge, controls, minimap, and viewport bindings.',
    component: OverviewExample,
  },
  {
    id: 'color-mode',
    title: 'Color Mode',
    category: 'Core',
    description: 'Switch between light, dark, system, and forced color modes.',
    component: ColorModeExample,
  },
  {
    id: 'reset',
    title: 'Reset Nodes',
    category: 'Core',
    description: 'Replace and clear the bound nodes and edges arrays cleanly.',
    component: ResetExample,
  },
  {
    id: 'two-way-viewport',
    title: 'Two-Way Viewport',
    category: 'Core',
    description: 'Two-way bind:viewport synchronization with programmatic pan and fitView.',
    component: TwoWayViewportExample,
  },
  {
    id: 'unmount',
    title: 'Unmount / Remount',
    category: 'Core',
    description: 'Toggle SvelteFlow mounting to verify clean WASM store creation and disposal.',
    component: UnmountExample,
  },

  // Edges & Routing (5)
  {
    id: 'edges',
    title: 'Edges Showcase',
    category: 'Edges & Routing',
    description: 'Bezier, smoothstep, simplebezier, step, straight, animated, markers, and reconnectable custom edges.',
    component: EdgesExample,
  },
  {
    id: 'edge-toolbar',
    title: 'Edge Toolbar',
    category: 'Edges & Routing',
    description: 'Floating EdgeToolbar action pill anchored to edge midpoints.',
    component: EdgeToolbarExample,
  },
  {
    id: 'custom-connection-line',
    title: 'Custom Connection Line',
    category: 'Edges & Routing',
    description: 'Color-coded connection preview line driven by useConnection() and source handle ID.',
    component: CustomConnectionLineExample,
  },
  {
    id: 'validation',
    title: 'Validation',
    category: 'Edges & Routing',
    description: 'Restrict valid connections with isValidConnection and CSS handle states.',
    component: ValidationExample,
  },
  {
    id: 'handle-connect',
    title: 'Handle Connect',
    category: 'Edges & Routing',
    description: 'Single- and multi-handle nodes tracking live connection counts via useNodeConnections.',
    component: HandleConnectExample,
  },

  // Nodes & Subflows (7)
  {
    id: 'customnode',
    title: 'Custom Node',
    category: 'Nodes & Subflows',
    description: 'Interactive color-picker node driving the canvas CSS background variable.',
    component: CustomNodeExample,
  },
  {
    id: 'detached-handle',
    title: 'Detached Handle',
    category: 'Nodes & Subflows',
    description: 'Custom node rendering a detached source button nested inside Handle.',
    component: DetachedHandleExample,
  },
  {
    id: 'node-resizer',
    title: 'Node Resizer',
    category: 'Nodes & Subflows',
    description: 'Default, directional, custom icon, min/max, aspect-ratio, parent-bound, and fixed-extent resizers.',
    component: NodeResizerExample,
  },
  {
    id: 'node-toolbar',
    title: 'Node Toolbar',
    category: 'Nodes & Subflows',
    description: 'All four positions, three alignments, and multi-selection NodeToolbar.',
    component: NodeToolbarExample,
  },
  {
    id: 'subflows',
    title: 'Subflows',
    category: 'Nodes & Subflows',
    description: 'Nested parent-child groups with fixed extent, parent extent, expandParent, and DebugNode.',
    component: SubflowsExample,
  },
  {
    id: 'dagre',
    title: 'Auto Layout (Layered)',
    category: 'Nodes & Subflows',
    description: 'Pure TypeScript Sugiyama layered DAG auto-layout supporting TB and LR directions.',
    component: DagreExample,
  },
  {
    id: 'custom-minimap',
    title: 'Custom MiniMap',
    category: 'Nodes & Subflows',
    description: 'Custom circular MiniMap node component with dynamic node insertion and visibility toggle.',
    component: CustomMiniMapExample,
  },

  // Interactions & Selection (6)
  {
    id: 'a11y',
    title: 'Accessibility',
    category: 'Interactions & Selection',
    description: 'Custom ariaLabelConfig messages and autoPanOnNodeFocus toggle.',
    component: A11yExample,
  },
  {
    id: 'drag-n-drop',
    title: 'Drag & Drop',
    category: 'Interactions & Selection',
    description: 'Drag nodes from a sidebar palette onto the canvas using screenToFlowPosition.',
    component: DragNDropExample,
  },
  {
    id: 'drag-threshold',
    title: 'Drag Threshold',
    category: 'Interactions & Selection',
    description: 'Live sliders for nodeDragThreshold, paneDragThreshold, snapGrid, and panOnDrag modes.',
    component: DragThresholdExample,
  },
  {
    id: 'figma',
    title: 'Figma Controls',
    category: 'Interactions & Selection',
    description: 'Partial box selection, scroll-to-pan, and middle/right mouse button panning.',
    component: FigmaExample,
  },
  {
    id: 'interaction',
    title: 'Interaction Options',
    category: 'Interactions & Selection',
    description: 'Runtime toggles for drag, connect, select, scroll/pinch/double-click zoom, and pan modes.',
    component: InteractionExample,
  },
  {
    id: 'key-handler',
    title: 'Key Handler',
    category: 'Interactions & Selection',
    description: 'Observes Shift selection-box mode on the pane and clears stale modifiers automatically.',
    component: KeyHandlerExample,
  },

  // Hooks & State (5)
  {
    id: 'usesvelteflow',
    title: 'useSvelteFlow',
    category: 'Hooks & State',
    description: 'Interactive sidebar exercising zoom, fitView, setCenter, deleteElements, addNodes, and toObject.',
    component: UseSvelteFlowExample,
  },
  {
    id: 'usenodesdata',
    title: 'useNodesData',
    category: 'Hooks & State',
    description: 'Reactive data pipeline connecting text input, uppercase transform, and result nodes.',
    component: UseNodesDataExample,
  },
  {
    id: 'useupdatenodeinternals',
    title: 'useUpdateNodeInternals',
    category: 'Hooks & State',
    description: 'Dynamically add source handles and re-measure handle geometry via useUpdateNodeInternals.',
    component: UseUpdateNodeInternalsExample,
  },
  {
    id: 'setnodes-batching',
    title: 'SetNodes Batching',
    category: 'Hooks & State',
    description: 'Queue sequential node array assignments and multiple updateNode calls in one event tick.',
    component: SetNodesBatchingExample,
  },
  {
    id: 'add-node-on-drop',
    title: 'Add Node on Drop',
    category: 'Hooks & State',
    description: 'Drop a connection onto the pane to spawn a new node with screen/flow round-trip verification.',
    component: AddNodeOnDropExample,
  },

  // Advanced & Stress (3)
  {
    id: 'intersections',
    title: 'Intersections',
    category: 'Advanced & Stress',
    description: 'Highlight overlapping nodes in real time during drag via getIntersectingNodes.',
    component: IntersectionsExample,
  },
  {
    id: 'shadow-dom',
    title: 'Shadow DOM',
    category: 'Advanced & Stress',
    description: 'Mount SvelteFlow inside an open ShadowRoot with inlined @wasmflow-rs/svelte styles.',
    component: ShadowDomExample,
  },
  {
    id: 'stress',
    title: 'Stress Test',
    category: 'Advanced & Stress',
    description: '25×25 grid (625 nodes, 624 edges) with viewport culling powered by Rust/WASM.',
    component: StressExample,
  },
];
