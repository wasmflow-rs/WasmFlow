<script lang="ts" setup>
import MultiFlowInstance from './MultiFlowInstance.vue';

const props = defineProps<{ colorMode?: 'light' | 'dark' }>();
</script>

<template>
  <div class="multiflows-wrap">
    <div class="multiflows-pane">
      <div class="backgrounds-tag">Flow A</div>
      <MultiFlowInstance id="flow-a" :color-mode="props.colorMode" />
    </div>
    <div class="multiflows-pane">
      <div class="backgrounds-tag">Flow B</div>
      <MultiFlowInstance id="flow-b" :color-mode="props.colorMode" />
    </div>
  </div>
</template>
