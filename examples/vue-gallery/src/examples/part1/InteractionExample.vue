<script lang="ts" setup>
import {
  Controls,
  MiniMap,
  PanOnScrollMode,
  Panel,
  VueFlow,
  setupVueFlow,
  type Connection,
  type Edge,
  type Node,
} from '@wasmflow-rs/vue';
import { ref, shallowRef } from 'vue';

const props = defineProps<{ colorMode?: 'light' | 'dark' }>();

const { addEdges } = setupVueFlow();

const nodes = shallowRef<Node[]>([
  { id: '1', type: 'input', data: { label: 'Node 1' }, position: { x: 250, y: 5 } },
  { id: '2', data: { label: 'Node 2' }, position: { x: 100, y: 100 } },
  { id: '3', data: { label: 'Node 3' }, position: { x: 400, y: 100 } },
  { id: '4', data: { label: 'Node 4' }, position: { x: 400, y: 200 } },
]);

const edges = shallowRef<Edge[]>([
  { id: 'e1-2', source: '1', target: '2', animated: true },
  { id: 'e1-3', source: '1', target: '3' },
]);

const isSelectable = ref(true);
const isDraggable = ref(true);
const isConnectable = ref(true);
const zoomOnScroll = ref(true);
const zoomOnPinch = ref(true);
const panOnScroll = ref(false);
const panOnScrollMode = ref<PanOnScrollMode>(PanOnScrollMode.Free);
const zoomOnDoubleClick = ref(true);
const panOnDrag = ref(true);
const lastEvent = ref('—');

function onConnect(connection: Connection) {
  addEdges([connection]);
}
</script>

<template>
  <div class="flow-fill">
    <VueFlow
      v-model:nodes="nodes"
      v-model:edges="edges"
      :elements-selectable="isSelectable"
      :nodes-draggable="isDraggable"
      :nodes-connectable="isConnectable"
      :zoom-on-scroll="zoomOnScroll"
      :zoom-on-pinch="zoomOnPinch"
      :pan-on-scroll="panOnScroll"
      :pan-on-scroll-mode="panOnScrollMode"
      :zoom-on-double-click="zoomOnDoubleClick"
      :pan-on-drag="panOnDrag"
      :color-mode="props.colorMode"
      fit-view-on-init
      @connect="onConnect"
      @pane-click="lastEvent = 'paneClick'"
      @node-drag-stop="({ node }) => (lastEvent = `dragStop:${node.id}`)"
      @move-end="({ flowTransform }) => (lastEvent = `zoom:${flowTransform.zoom.toFixed(2)}`)"
    >
      <MiniMap />
      <Controls />
      <Panel position="top-right">
        <div class="hud-panel" style="min-width: 196px">
          <label class="hud-field"><span>draggable</span><input v-model="isDraggable" type="checkbox" /></label>
          <label class="hud-field"><span>connectable</span><input v-model="isConnectable" type="checkbox" /></label>
          <label class="hud-field"><span>selectable</span><input v-model="isSelectable" type="checkbox" /></label>
          <label class="hud-field"><span>zoomOnScroll</span><input v-model="zoomOnScroll" type="checkbox" /></label>
          <label class="hud-field"><span>zoomOnPinch</span><input v-model="zoomOnPinch" type="checkbox" /></label>
          <label class="hud-field"><span>panOnScroll</span><input v-model="panOnScroll" type="checkbox" /></label>
          <label class="hud-field">
            <span>scrollMode</span>
            <select v-model="panOnScrollMode" class="hud-input">
              <option :value="PanOnScrollMode.Free">free</option>
              <option :value="PanOnScrollMode.Vertical">vertical</option>
              <option :value="PanOnScrollMode.Horizontal">horizontal</option>
            </select>
          </label>
          <label class="hud-field"><span>zoomOnDblClick</span><input v-model="zoomOnDoubleClick" type="checkbox" /></label>
          <label class="hud-field"><span>panOnDrag</span><input v-model="panOnDrag" type="checkbox" /></label>
          <div style="font-size: 11px; color: var(--text-muted)">Last: {{ lastEvent }}</div>
        </div>
      </Panel>
    </VueFlow>
  </div>
</template>
