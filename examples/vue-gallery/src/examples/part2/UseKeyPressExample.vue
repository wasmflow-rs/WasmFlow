<script lang="ts" setup>
import { Background, Panel, VueFlow, useKeyPress, type Edge, type Node } from '@wasmflow-rs/vue';
import { ref, shallowRef, watch } from 'vue';

const props = defineProps<{ colorMode?: 'light' | 'dark' }>();

const metaPressed = useKeyPress(['Meta']);
const comboPressed = useKeyPress(['Shift+Z', 'Control+z']);
const spacePressed = useKeyPress('Space');
const comboCount = ref(0);

watch(comboPressed, (pressed) => {
  if (pressed) {
    comboCount.value += 1;
  }
});

const nodes = shallowRef<Node[]>([
  { id: '1', type: 'input', data: { label: 'Hold Meta / Space' }, position: { x: 200, y: 60 } },
  { id: '2', type: 'output', data: { label: 'Press Shift+Z or Ctrl+Z' }, position: { x: 200, y: 180 } },
]);
const edges = shallowRef<Edge[]>([{ id: 'e1-2', source: '1', target: '2' }]);
</script>

<template>
  <div class="flow-fill">
    <VueFlow v-model:nodes="nodes" v-model:edges="edges" :color-mode="props.colorMode" fit-view-on-init>
      <Background />
      <Panel position="top-left">
        <div class="hud-panel" style="min-width: 260px">
          <div class="hud-field"><span>Meta pressed</span><strong>{{ metaPressed }}</strong></div>
          <div class="hud-field"><span>Space pressed</span><strong>{{ spacePressed }}</strong></div>
          <div class="hud-field"><span>Shift+Z / Ctrl+z</span><strong>{{ comboPressed }} ({{ comboCount }})</strong></div>
        </div>
      </Panel>
    </VueFlow>
  </div>
</template>
