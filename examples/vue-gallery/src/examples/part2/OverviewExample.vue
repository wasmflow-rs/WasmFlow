<script lang="ts" setup>
import {
  Background,
  Controls,
  MarkerType,
  MiniMap,
  Panel,
  VueFlow,
  type Edge,
  type Node,
  type SnapGrid,
} from '@wasmflow-rs/vue';
import { ref, shallowRef } from 'vue';

const props = defineProps<{ colorMode?: 'light' | 'dark' }>();

const nodes = shallowRef<Node[]>([
  { id: '1', type: 'input', data: { label: 'Welcome to WasmFlow Vue 3!' }, position: { x: 250, y: 0 } },
  { id: '2', data: { label: 'Default node' }, position: { x: 90, y: 105 } },
  {
    id: '3',
    data: { label: 'Custom styled node' },
    position: { x: 400, y: 105 },
    style: { background: '#d6d5e6', color: '#222138', border: '1px solid #222138', width: '180px' },
  },
  { id: '4', data: { label: 'Rust/WASM layout & pan/zoom' }, position: { x: 250, y: 215 } },
  { id: '5', data: { label: 'Explore all 37 Vue examples' }, position: { x: 250, y: 325 } },
  { id: '6', type: 'output', data: { label: 'Output A' }, position: { x: 95, y: 455 } },
  { id: '7', type: 'output', data: { label: 'Output B' }, position: { x: 400, y: 445 } },
]);

const edges = shallowRef<Edge[]>([
  { id: 'e1-2', source: '1', target: '2', label: 'edge label' },
  { id: 'e1-3', source: '1', target: '3' },
  { id: 'e3-4', source: '3', target: '4', animated: true, label: 'animated edge' },
  { id: 'e4-5', source: '4', target: '5', markerEnd: { type: MarkerType.ArrowClosed }, label: 'arrowhead' },
  { id: 'e5-6', source: '5', target: '6', type: 'smoothstep', label: 'smooth step' },
  {
    id: 'e5-7',
    source: '5',
    target: '7',
    type: 'step',
    style: { stroke: '#f6ab6c' },
    label: 'step edge',
    animated: true,
    labelStyle: { fill: '#f6ab6c', fontWeight: 700 },
  },
]);

const snapGrid: SnapGrid = [16, 16];
const lastEvent = ref('Ready');

function nodeStrokeColor(n: { type?: string; style?: any }): string {
  if (n.style && typeof n.style === 'object' && n.style.background) {
    return String(n.style.background);
  }
  if (n.type === 'input') return '#0041d0';
  if (n.type === 'output') return '#ff0072';
  return '#1a192b';
}

function nodeColor(n: { style?: any }): string {
  if (n.style && typeof n.style === 'object' && n.style.background) {
    return String(n.style.background);
  }
  return '#fff';
}
</script>

<template>
  <div class="flow-fill">
    <VueFlow
      v-model:nodes="nodes"
      v-model:edges="edges"
      :connection-line-style="{ stroke: '#9ca3af' }"
      snap-to-grid
      :snap-grid="snapGrid"
      :color-mode="props.colorMode"
      fit-view-on-init
      @init="() => (lastEvent = 'WASM flow initialized')"
      @node-drag-stop="({ node }) => (lastEvent = `Moved node ${node.id}`)"
      @pane-click="() => (lastEvent = 'Pane clicked')"
      @edge-click="({ edge }) => (lastEvent = `Edge ${edge.id} clicked`)"
      @move-end="({ flowTransform }) => (lastEvent = `Zoom ${flowTransform.zoom.toFixed(2)}x`)"
    >
      <MiniMap :node-stroke-color="nodeStrokeColor" :node-color="nodeColor" :node-border-radius="2" />
      <Controls orientation="horizontal" />
      <Background variant="lines" />
      <Panel position="top-left">
        <div class="hud-panel">
          <strong>Overview</strong>
          <span style="color: var(--text-muted)">{{ lastEvent }}</span>
        </div>
      </Panel>
    </VueFlow>
  </div>
</template>
