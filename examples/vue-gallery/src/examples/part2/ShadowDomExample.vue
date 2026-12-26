<script lang="ts" setup>
import { Background, VueFlow, type Node, type NodeMouseEvent } from '@wasmflow-rs/vue';
import flowStyles from '@wasmflow-rs/vue/style.css?inline';
import { onMounted, ref, shallowRef } from 'vue';

const props = defineProps<{ colorMode?: 'light' | 'dark' }>();

const nodes = shallowRef<Node[]>([
  { id: 'a', position: { x: 60, y: 60 }, data: { label: 'Shadow DOM Node A' } },
  { id: 'b', position: { x: 280, y: 150 }, data: { label: 'Shadow DOM Node B' } },
]);

const host = ref<HTMLDivElement | null>(null);
const container = shallowRef<HTMLDivElement | null>(null);
const lastClick = ref('No clicks yet');

onMounted(() => {
  if (!host.value) return;
  const root = host.value.shadowRoot ?? host.value.attachShadow({ mode: 'open' });
  const style = document.createElement('style');
  style.textContent = flowStyles;
  const target = document.createElement('div');
  target.style.width = '100%';
  target.style.height = '100%';
  root.replaceChildren(style, target);
  container.value = target;
});

function onNodeClick({ node }: NodeMouseEvent) {
  lastClick.value = `Clicked node ${node.id}`;
}

function onPaneClick() {
  lastClick.value = 'Clicked shadow pane';
}
</script>

<template>
  <div class="shadow-page">
    <div class="hud-panel" style="flex-direction: row; align-items: center; justify-content: space-between">
      <span>Mounted inside an open <code>ShadowRoot</code> with inlined <code>@wasmflow-rs/vue/style.css</code>.</span>
      <output data-testid="last-click" style="font-weight: 600">{{ lastClick }}</output>
    </div>
    <div ref="host" class="shadow-host" />
    <Teleport v-if="container" :to="container">
      <VueFlow
        v-model:nodes="nodes"
        :node-drag-threshold="12"
        :color-mode="props.colorMode"
        fit-view-on-init
        @node-click="onNodeClick"
        @pane-click="onPaneClick"
      >
        <Background />
      </VueFlow>
    </Teleport>
  </div>
</template>
