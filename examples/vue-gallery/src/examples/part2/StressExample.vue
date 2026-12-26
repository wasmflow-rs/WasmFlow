<script lang="ts" setup>
import { Background, Panel, VueFlow, setupVueFlow, type Edge, type Node } from '@wasmflow-rs/vue';
import { ref, shallowRef } from 'vue';

const props = defineProps<{ colorMode?: 'light' | 'dark' }>();

function buildGrid(cols: number, rows: number) {
  const createdNodes: Node[] = [];
  const createdEdges: Edge[] = [];
  let nodeId = 1;
  let prevId: number | null = null;
  for (let y = 0; y < rows; y += 1) {
    for (let x = 0; x < cols; x += 1) {
      createdNodes.push({
        id: String(nodeId),
        data: { label: `N${nodeId}` },
        position: { x: x * 96, y: y * 54 },
        style: { width: '56px', fontSize: '11px' },
        class: 'light',
      });
      if (prevId !== null) {
        createdEdges.push({ id: `e${prevId}-${nodeId}`, source: String(prevId), target: String(nodeId) });
      }
      prevId = nodeId;
      nodeId += 1;
    }
  }
  return { createdNodes, createdEdges };
}

const initial = buildGrid(25, 20);
const nodes = shallowRef<Node[]>(initial.createdNodes);
const edges = shallowRef<Edge[]>(initial.createdEdges);
const { fitView } = setupVueFlow();
const flowEl = ref<HTMLElement | null>(null);

function toggleClass() {
  nodes.value = nodes.value.map((el) => ({
    ...el,
    class: el.class === 'light' ? 'dark' : 'light',
  }));
}

async function updatePos() {
  const width = flowEl.value?.clientWidth ?? 800;
  const height = flowEl.value?.clientHeight ?? 600;
  nodes.value = nodes.value.map((el) => ({
    ...el,
    position: {
      x: Math.round(Math.random() * width * 3),
      y: Math.round(Math.random() * height * 3),
    },
  }));
  await fitView({ duration: 400, padding: 0.2 });
}
</script>

<template>
  <div ref="flowEl" class="flow-fill">
    <VueFlow
      v-model:nodes="nodes"
      v-model:edges="edges"
      :min-zoom="0.1"
      :color-mode="props.colorMode"
      fit-view-on-init
    >
      <Background />
      <Panel position="top-right">
        <div class="hud-panel">
          <div class="hud-row">
            <span style="color: var(--text-muted)">{{ nodes.length }} nodes / {{ edges.length }} edges</span>
            <button type="button" class="btn primary" @click="updatePos">update positions</button>
            <button type="button" class="btn" @click="toggleClass">toggle class</button>
          </div>
        </div>
      </Panel>
    </VueFlow>
  </div>
</template>
