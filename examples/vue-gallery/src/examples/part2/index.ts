import { markRaw } from 'vue';
import type { GalleryExample } from '../types';
import NodeResizerExample from './NodeResizerExample.vue';
import NodeToolbarExample from './NodeToolbarExample.vue';
import NodeTypeChangeExample from './NodeTypeChangeExample.vue';
import OverviewExample from './OverviewExample.vue';
import PiniaExample from './PiniaExample.vue';
import ProviderExample from './ProviderExample.vue';
import RGBFlowExample from './RGBFlowExample.vue';
import SaveRestoreExample from './SaveRestoreExample.vue';
import ScreenshotExample from './ScreenshotExample.vue';
import ShadowDomExample from './ShadowDomExample.vue';
import SnapHandleExample from './SnapHandleExample.vue';
import StressExample from './StressExample.vue';
import SwitchExample from './SwitchExample.vue';
import UnidirectionalExample from './UnidirectionalExample.vue';
import UpdatableEdgeExample from './UpdatableEdgeExample.vue';
import UpdateNodeExample from './UpdateNodeExample.vue';
import UseKeyPressExample from './UseKeyPressExample.vue';
import ValidationExample from './ValidationExample.vue';

export const PART2_EXAMPLES: GalleryExample[] = [
  {
    id: 'NodeResizer',
    title: 'Node Resizer',
    category: 'Nodes & Subflows',
    description: 'Always-visible, selection-gated, custom-icon, and horizontal-only node resizers.',
    component: markRaw(NodeResizerExample),
  },
  {
    id: 'NodeToolbar',
    title: 'Node Toolbar',
    category: 'Nodes & Subflows',
    description: 'Top, right, bottom, left, and pinned floating toolbars anchored to nodes.',
    component: markRaw(NodeToolbarExample),
  },
  {
    id: 'NodeTypeChange',
    title: 'Node Type Change',
    category: 'Nodes & Subflows',
    description: 'Switch node types dynamically between default and output.',
    component: markRaw(NodeTypeChangeExample),
  },
  {
    id: 'Overview',
    title: 'Overview',
    category: 'Core',
    description: 'Flagship showcase with markers, animated/step edges, MiniMap, Controls, and snap grid.',
    component: markRaw(OverviewExample),
  },
  {
    id: 'Pinia',
    title: 'Pinia (Reactive Store)',
    category: 'Hooks & State',
    description: 'Centralized reactive store built with a lightweight Vue defineStore() helper.',
    component: markRaw(PiniaExample),
  },
  {
    id: 'Provider',
    title: 'Provider',
    category: 'Hooks & State',
    description: 'Sibling sidebar reading viewport, nodes, and selection via VueFlowProvider.',
    component: markRaw(ProviderExample),
  },
  {
    id: 'RGBFlow',
    title: 'RGB Flow',
    category: 'Hooks & State',
    description: 'Live RGB sliders updating custom edge labels and the mixed output swatch.',
    component: markRaw(RGBFlowExample),
  },
  {
    id: 'SaveRestore',
    title: 'Save & Restore',
    category: 'Hooks & State',
    description: 'Persist and restore graph state + viewport via toObject() / fromObject() and localStorage.',
    component: markRaw(SaveRestoreExample),
  },
  {
    id: 'Screenshot',
    title: 'Screenshot',
    category: 'Advanced & Stress',
    description: 'Native XMLSerializer + Canvas capture exporting SVG or PNG with zero html-to-image.',
    component: markRaw(ScreenshotExample),
  },
  {
    id: 'ShadowDom',
    title: 'Shadow DOM',
    category: 'Advanced & Stress',
    description: 'Flow mounted inside an open ShadowRoot with inlined stylesheet and click tracking.',
    component: markRaw(ShadowDomExample),
  },
  {
    id: 'SnapHandle',
    title: 'Snap Handle',
    category: 'Edges & Routing',
    description: 'Magnetic custom connection line highlighting and snapping to the nearest handle.',
    component: markRaw(SnapHandleExample),
  },
  {
    id: 'Stress',
    title: 'Stress',
    category: 'Advanced & Stress',
    description: '500-node grid stress test with animated fitView repositioning and class toggles.',
    component: markRaw(StressExample),
  },
  {
    id: 'Switch',
    title: 'Switch',
    category: 'Core',
    description: 'Swap complete node and edge datasets seamlessly in a single instance.',
    component: markRaw(SwitchExample),
  },
  {
    id: 'Unidirectional',
    title: 'Unidirectional',
    category: 'Edges & Routing',
    description: 'Multi-handle loose-mode node graph routing directional step edges.',
    component: markRaw(UnidirectionalExample),
  },
  {
    id: 'UpdatableEdge',
    title: 'Updatable Edge',
    category: 'Edges & Routing',
    description: 'Reconnect edge targets via drag or button using reconnectEdge().',
    component: markRaw(UpdatableEdgeExample),
  },
  {
    id: 'UpdateNode',
    title: 'Update Node',
    category: 'Nodes & Subflows',
    description: 'Edit node label, background color, and hidden state live via updateNode().',
    component: markRaw(UpdateNodeExample),
  },
  {
    id: 'UseKeyPress',
    title: 'useKeyPress',
    category: 'Hooks & State',
    description: 'Native DOM key-press tracker monitoring Meta, Space, and Shift+Z / Ctrl+z combos.',
    component: markRaw(UseKeyPressExample),
  },
  {
    id: 'Validation',
    title: 'Validation',
    category: 'Interactions & Selection',
    description: 'Per-handle isValidConnection guard restricting connections to target node B.',
    component: markRaw(ValidationExample),
  },
];
