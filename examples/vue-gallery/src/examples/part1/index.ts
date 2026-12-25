import { markRaw } from 'vue';
import type { GalleryExample } from '../types';
import BackgroundsExample from './BackgroundsExample.vue';
import BasicExample from './BasicExample.vue';
import ColorModeExample from './ColorModeExample.vue';
import ConfirmDeleteExample from './ConfirmDeleteExample.vue';
import CustomConnectionLineExample from './CustomConnectionLineExample.vue';
import CustomNodeExample from './CustomNodeExample.vue';
import DragNDropExample from './DragNDropExample.vue';
import DragThresholdExample from './DragThresholdExample.vue';
import EasyConnectExample from './EasyConnectExample.vue';
import EdgesExample from './EdgesExample.vue';
import EdgeTypesExample from './EdgeTypesExample.vue';
import EmptyExample from './EmptyExample.vue';
import FloatingEdgesExample from './FloatingEdgesExample.vue';
import HiddenExample from './HiddenExample.vue';
import InteractionExample from './InteractionExample.vue';
import LayoutingExample from './LayoutingExample.vue';
import MathExample from './MathExample.vue';
import MultiFlowsExample from './MultiFlowsExample.vue';
import NestingExample from './NestingExample.vue';

export const PART1_EXAMPLES: GalleryExample[] = [
  {
    id: 'Backgrounds',
    title: 'Backgrounds',
    category: 'Core',
    description: 'Four background variants: dots, lines, cross, and layered dual grids.',
    component: markRaw(BackgroundsExample),
  },
  {
    id: 'Basic',
    title: 'Basic',
    category: 'Core',
    description: 'Minimal interactive graph with viewport reset, random positions, class toggle, and toObject().',
    component: markRaw(BasicExample),
  },
  {
    id: 'ColorMode',
    title: 'Color Mode',
    category: 'Core',
    description: 'Live switching between light, dark, and system color modes.',
    component: markRaw(ColorModeExample),
  },
  {
    id: 'ConfirmDelete',
    title: 'Confirm Delete',
    category: 'Interactions & Selection',
    description: 'Async confirmation dialog intercepting deletions via onBeforeDelete.',
    component: markRaw(ConfirmDeleteExample),
  },
  {
    id: 'CustomConnectionLine',
    title: 'Custom Connection Line',
    category: 'Edges & Routing',
    description: 'Animated custom SVG connection line component during handle drag.',
    component: markRaw(CustomConnectionLineExample),
  },
  {
    id: 'CustomNode',
    title: 'Custom Node',
    category: 'Nodes & Subflows',
    description: 'Interactive color selector custom node with multiple named source handles.',
    component: markRaw(CustomNodeExample),
  },
  {
    id: 'DragNDrop',
    title: 'Drag & Drop',
    category: 'Interactions & Selection',
    description: 'Drag palette chips onto the flow canvas using screenToFlowCoordinate().',
    component: markRaw(DragNDropExample),
  },
  {
    id: 'DragThreshold',
    title: 'Drag Threshold',
    category: 'Interactions & Selection',
    description: 'Configurable node/pane drag thresholds, panOnDrag buttons, snapGrid, and event log.',
    component: markRaw(DragThresholdExample),
  },
  {
    id: 'EasyConnect',
    title: 'Easy Connect',
    category: 'Edges & Routing',
    description: 'Full-node hit handles that draw straight floating edges between nodes.',
    component: markRaw(EasyConnectExample),
  },
  {
    id: 'EdgeTypes',
    title: 'Edge Types',
    category: 'Edges & Routing',
    description: 'Matrix comparing bezier, step, smoothstep, and straight edges across 8 directions.',
    component: markRaw(EdgeTypesExample),
  },
  {
    id: 'Edges',
    title: 'Edges',
    category: 'Edges & Routing',
    description: 'Built-in edge variants, markers, styled labels, and EdgeLabelRenderer custom edges.',
    component: markRaw(EdgesExample),
  },
  {
    id: 'Empty',
    title: 'Empty',
    category: 'Core',
    description: 'Empty canvas ready for dynamically adding and connecting new nodes.',
    component: markRaw(EmptyExample),
  },
  {
    id: 'FloatingEdges',
    title: 'Floating Edges',
    category: 'Edges & Routing',
    description: 'Radial nodes connected with perimeter-intersecting floating bezier edges.',
    component: markRaw(FloatingEdgesExample),
  },
  {
    id: 'Hidden',
    title: 'Hidden',
    category: 'Core',
    description: 'Toggle visibility of all nodes and edges in sync.',
    component: markRaw(HiddenExample),
  },
  {
    id: 'Interaction',
    title: 'Interaction',
    category: 'Interactions & Selection',
    description: 'Runtime toggles for dragging, connecting, selecting, zooming, and scroll modes.',
    component: markRaw(InteractionExample),
  },
  {
    id: 'Layouting',
    title: 'Layouting',
    category: 'Advanced & Stress',
    description: 'Pure-TS layered auto-layout (LR/TB) with animated step-by-step process execution.',
    component: markRaw(LayoutingExample),
  },
  {
    id: 'Math',
    title: 'Math',
    category: 'Hooks & State',
    description: 'Reactive dataflow graph computing live math via useNodeConnections and useNodesData.',
    component: markRaw(MathExample),
  },
  {
    id: 'MultiFlows',
    title: 'Multi Flows',
    category: 'Advanced & Stress',
    description: 'Two completely isolated VueFlow WASM instances running side by side.',
    component: markRaw(MultiFlowsExample),
  },
  {
    id: 'Nesting',
    title: 'Nesting',
    category: 'Nodes & Subflows',
    description: 'Out-of-order parent-child subflows, extent clamping, expandParent, and reparenting.',
    component: markRaw(NestingExample),
  },
];
