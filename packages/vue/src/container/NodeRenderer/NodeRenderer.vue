<script lang="ts" setup>
import NodeWrapper from '../../components/Nodes/NodeWrapper';
import { storeToRefs, useVueFlowStore } from '../../composables';

const { visibleNodeIds } = storeToRefs(useVueFlowStore());
</script>

<script lang="ts">
export default {
  name: 'NodeRenderer',
};
</script>

<template>
  <div class="wasm-flow__nodes">
    <NodeWrapper v-for="nodeId of visibleNodeIds" :key="nodeId" :id="nodeId" />
  </div>
</template>
