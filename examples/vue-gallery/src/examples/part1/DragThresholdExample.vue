<script lang="ts" setup>
import { Background, Panel, VueFlow, type Node, type NodeMouseEvent } from '@wasmflow-rs/vue';
import { computed, ref, shallowRef } from 'vue';

const props = defineProps<{ colorMode?: 'light' | 'dark' }>();

const nodes = shallowRef<Node[]>([
  { id: '1', data: { label: 'Node 1' }, position: { x: 0, y: 0 } },
  { id: '2', data: { label: 'Node 2' }, position: { x: 200, y: 100 } },
  { id: '3', data: { label: 'Node 3' }, position: { x: 0, y: 200 } },
]);

const panOnDragOptions: Record<string, boolean | number[]> = {
  'true': true,
  'false': false,
  '[1, 2]': [1, 2],
  '[0, 1, 2]': [0, 1, 2],
  '[2]': [2],
};

const dragThreshold = ref(1);
const paneDragThreshold = ref(1);
const selectionOnDrag = ref(true);
const panOnDrag = ref('[1, 2]');
const snapGridSize = ref(0);
const messages = ref<string[]>([]);
let eventCounter = 0;

const snapToGrid = computed(() => snapGridSize.value > 0);

function log(msg: string) {
  eventCounter += 1;
  messages.value = [`#${eventCounter} ${msg}`, ...messages.value].slice(0, 10);
}

function onNodeClick({ node }: NodeMouseEvent) {
  log(`node click: ${node.id}`);
}

function onPaneContextMenu(event: MouseEvent) {
  event.preventDefault();
  log('pane context menu');
}
</script>

<template>
  <div class="flow-fill">
    <VueFlow
      v-model:nodes="nodes"
      :node-drag-threshold="dragThreshold"
      :pane-drag-threshold="paneDragThreshold"
      :snap-to-grid="snapToGrid"
      :snap-grid="snapToGrid ? [snapGridSize, snapGridSize] : undefined"
      :selection-on-drag="selectionOnDrag"
      :pan-on-drag="panOnDragOptions[panOnDrag]"
      :color-mode="props.colorMode"
      fit-view-on-init
      @node-click="onNodeClick"
      @pane-click="log('pane click')"
      @pane-context-menu="onPaneContextMenu"
      @move-start="log('move start')"
      @move-end="log('move end')"
      @selection-start="log('selection start')"
      @selection-end="log('selection end')"
    >
      <Background :gap="snapToGrid ? snapGridSize : undefined" />
      <Panel position="top-left">
        <div class="hud-panel" style="min-width: 240px">
          <label class="hud-field">
            <span>nodeDragThreshold</span>
            <input v-model.number="dragThreshold" class="hud-input" type="number" min="0" style="width: 64px" />
          </label>
          <label class="hud-field">
            <span>paneDragThreshold</span>
            <input v-model.number="paneDragThreshold" class="hud-input" type="number" min="0" style="width: 64px" />
          </label>
          <label class="hud-field">
            <span>panOnDrag</span>
            <select v-model="panOnDrag" class="hud-input">
              <option v-for="option in Object.keys(panOnDragOptions)" :key="option" :value="option">
                {{ option }}
              </option>
            </select>
          </label>
          <label class="hud-field">
            <span>selectionOnDrag</span>
            <input v-model="selectionOnDrag" type="checkbox" />
          </label>
          <label class="hud-field">
            <span>snapGrid (0 = off)</span>
            <input v-model.number="snapGridSize" class="hud-input" type="number" min="0" style="width: 64px" />
          </label>
          <div class="hud-row">
            <button type="button" class="btn" @click="messages = []">Clear log</button>
          </div>
          <ul v-if="messages.length" class="log-list">
            <li v-for="msg in messages" :key="msg">{{ msg }}</li>
          </ul>
        </div>
      </Panel>
    </VueFlow>
  </div>
</template>
