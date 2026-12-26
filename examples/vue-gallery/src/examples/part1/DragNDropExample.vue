<script lang="ts" setup>
import { Background, VueFlow, setupVueFlow, type Connection, type Edge, type Node } from '@wasmflow-rs/vue';
import { shallowRef } from 'vue';

const props = defineProps<{ colorMode?: 'light' | 'dark' }>();

const { addEdges, addNodes, screenToFlowCoordinate } = setupVueFlow();

let counter = 1;
const nodes = shallowRef<Node[]>([
  { id: '1', type: 'input', data: { label: 'input node' }, position: { x: 250, y: 20 } },
]);
const edges = shallowRef<Edge[]>([]);

function onDragStart(event: DragEvent, nodeType: string) {
  if (event.dataTransfer) {
    event.dataTransfer.setData('application/wasmflow', nodeType);
    event.dataTransfer.effectAllowed = 'move';
  }
}

function onDragOver(event: DragEvent) {
  event.preventDefault();
  if (event.dataTransfer) {
    event.dataTransfer.dropEffect = 'move';
  }
}

function onDrop(event: DragEvent) {
  const type = event.dataTransfer?.getData('application/wasmflow');
  if (!type) return;
  const position = screenToFlowCoordinate({ x: event.clientX, y: event.clientY });
  counter += 1;
  addNodes({
    id: `dnd_${counter}`,
    type,
    position,
    data: { label: `${type} node #${counter}` },
  });
}

function addClick(type: string) {
  counter += 1;
  addNodes({
    id: `dnd_${counter}`,
    type,
    position: { x: 80 + (counter % 5) * 60, y: 80 + (counter % 4) * 55 },
    data: { label: `${type} node #${counter}` },
  });
}

function onConnect(connection: Connection) {
  addEdges([connection]);
}
</script>

<template>
  <div class="split-flow" @drop="onDrop" @dragover="onDragOver">
    <div class="split-flow-canvas">
      <VueFlow
        v-model:nodes="nodes"
        v-model:edges="edges"
        :color-mode="props.colorMode"
        fit-view-on-init
        @connect="onConnect"
      >
        <Background />
      </VueFlow>
    </div>
    <aside class="split-flow-aside">
      <div style="font-weight: 600">Drag nodes onto the pane</div>
      <div style="color: var(--text-muted)">Or click a chip to insert directly.</div>
      <div class="dnd-chip input" draggable="true" @dragstart="onDragStart($event, 'input')" @click="addClick('input')">
        Input Node
      </div>
      <div class="dnd-chip" draggable="true" @dragstart="onDragStart($event, 'default')" @click="addClick('default')">
        Default Node
      </div>
      <div class="dnd-chip output" draggable="true" @dragstart="onDragStart($event, 'output')" @click="addClick('output')">
        Output Node
      </div>
    </aside>
  </div>
</template>
