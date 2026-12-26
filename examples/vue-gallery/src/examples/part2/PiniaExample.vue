<script lang="ts" setup>
import { Background, Panel, VueFlow, setupVueFlow, type Connection } from '@wasmflow-rs/vue';
import { useFlowStore } from './piniaStore';

const props = defineProps<{ colorMode?: 'light' | 'dark' }>();

const store = useFlowStore();
const { addEdges } = setupVueFlow();

function onConnect(params: Connection) {
  addEdges([params]);
}
</script>

<template>
  <div class="flow-fill">
    <VueFlow
      v-model:nodes="store.nodes"
      v-model:edges="store.edges"
      :color-mode="props.colorMode"
      fit-view-on-init
      @connect="onConnect"
    >
      <Background />
      <Panel position="top-right">
        <div class="hud-panel">
          <div class="hud-row">
            <button type="button" class="btn" @click="store.updatePositions">Shuffle</button>
            <button type="button" class="btn" @click="store.toggleClass">Toggle class</button>
            <button type="button" class="btn" @click="store.log">Snapshot</button>
            <button type="button" class="btn" @click="store.clear">Clear</button>
            <button type="button" class="btn primary" @click="store.reset">Reset</button>
          </div>
          <span style="font-size: 11px; color: var(--text-muted)">{{ store.lastLog }}</span>
        </div>
      </Panel>
    </VueFlow>
  </div>
</template>
