import { useState } from 'react';
import {
  BackgroundsExample,
  CustomNodesExample,
  EdgeTypesExample,
  NodeResizerExample,
  OverviewExample,
  ReconnectEdgeExample,
  SubflowsExample,
  ToolbarsExample,
} from './examples/CoreExamples';
import {
  A11yExample,
  FloatingEdgesExample,
  InteractionsExample,
  InteractiveMiniMapExample,
  SaveRestoreExample,
  StressTestExample,
  ValidationExample,
} from './examples/AdvancedExamples';

type ExampleDef = {
  id: string;
  title: string;
  description: string;
  component: (props: { colorMode: 'light' | 'dark' }) => React.JSX.Element;
};

const EXAMPLES: ExampleDef[] = [
  {
    id: 'overview',
    title: 'Overview',
    description: 'Built-in nodes, animated edges, markers, Background, Controls, MiniMap & Panel',
    component: OverviewExample,
  },
  {
    id: 'edges',
    title: 'Edge Types & Labels',
    description: 'Bezier, SimpleBezier, SmoothStep, Step, Straight & interactive EdgeLabelRenderer',
    component: EdgeTypesExample,
  },
  {
    id: 'custom-nodes',
    title: 'Custom Nodes & Drag Handle',
    description: 'Live useNodesData propagation, color picker, slider & scoped .custom-drag-handle',
    component: CustomNodesExample,
  },
  {
    id: 'subflows',
    title: 'Subflows & Z-Index Modes',
    description: 'Nested parent/child groups, extent: "parent", expandParent & auto/basic/manual z-index',
    component: SubflowsExample,
  },
  {
    id: 'resizer',
    title: 'Node Resizer',
    description: 'NodeResizer, ResizeControlLine, keepAspectRatio & min/max bounds',
    component: NodeResizerExample,
  },
  {
    id: 'toolbars',
    title: 'Node & Edge Toolbars',
    description: 'Portaled NodeToolbar (positions/alignments) & EdgeToolbar floating actions',
    component: ToolbarsExample,
  },
  {
    id: 'reconnect',
    title: 'Reconnect Edges',
    description: 'Drag source/target edge anchors to rewire connections cleanly',
    component: ReconnectEdgeExample,
  },
  {
    id: 'validation',
    title: 'Validation & Modes',
    description: 'isValidConnection rules, Strict vs Loose modes & custom ConnectionLine status',
    component: ValidationExample,
  },
  {
    id: 'interactions',
    title: 'Interactions & Selection',
    description: 'Partial/Full box selection, panOnScroll modes, snapToGrid & connectOnClick',
    component: InteractionsExample,
  },
  {
    id: 'save-restore',
    title: 'Save, Restore & Viewport',
    description: 'toObject JSON snapshot, undo/redo, fitView, setCenter & animated transitions',
    component: SaveRestoreExample,
  },
  {
    id: 'backgrounds',
    title: 'Backgrounds',
    description: 'Dots, Lines, Cross & dual-layered blueprint grids',
    component: BackgroundsExample,
  },
  {
    id: 'minimap',
    title: 'Interactive MiniMap',
    description: 'Pannable & zoomable WASM-laid-out MiniMap with inversePan & node colors',
    component: InteractiveMiniMapExample,
  },
  {
    id: 'floating-edges',
    title: 'Floating Edges',
    description: 'Dynamic border-intersection floating edges + proximity connection radius',
    component: FloatingEdgesExample,
  },
  {
    id: 'a11y',
    title: 'Keyboard & A11y',
    description: 'Tab focus, Enter/Space select, Arrow move, Delete remove & ARIA live announcements',
    component: A11yExample,
  },
  {
    id: 'stress',
    title: 'Stress Test (WASM)',
    description: 'Up to 2,000 nodes with SpatialGrid viewport culling & live Rust engine telemetry',
    component: StressTestExample,
  },
];

export function App() {
  const [activeId, setActiveId] = useState(EXAMPLES[0].id);
  const [colorMode, setColorMode] = useState<'light' | 'dark'>('light');

  const active = EXAMPLES.find((e) => e.id === activeId) ?? EXAMPLES[0];
  const ActiveComponent = active.component;

  return (
    <div className={`app ${colorMode}`}>
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-row">
            <h1>WasmFlow</h1>
            <span className="wasm-badge">Rust / WASM</span>
          </div>
          <p>Zero-D3 xyflow rebuild · {EXAMPLES.length} live demos</p>
        </div>
        <nav className="nav-list" aria-label="Examples">
          {EXAMPLES.map((ex, i) => (
            <button
              key={ex.id}
              type="button"
              className={`nav-item ${ex.id === active.id ? 'active' : ''}`}
              onClick={() => setActiveId(ex.id)}
            >
              <span>
                {i + 1}. {ex.title}
              </span>
            </button>
          ))}
        </nav>
        <div className="sidebar-footer">
          <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>Theme</span>
          <button
            type="button"
            className="btn"
            onClick={() => setColorMode((m) => (m === 'light' ? 'dark' : 'light'))}
          >
            {colorMode === 'light' ? 'Dark Mode' : 'Light Mode'}
          </button>
        </div>
      </aside>
      <main className="main">
        <header className="topbar">
          <div>
            <span className="topbar-title">{active.title}</span>
            <span className="topbar-desc">{active.description}</span>
          </div>
        </header>
        <div className="canvas-wrap">
          <ActiveComponent key={active.id} colorMode={colorMode} />
        </div>
      </main>
    </div>
  );
}
