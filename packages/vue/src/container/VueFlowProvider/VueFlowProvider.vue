<script lang="ts" setup>
import { useCreateVueFlow } from '../../composables/useCreateVueFlow';
import type { VueFlowProps } from '../../types';

const props = defineProps<VueFlowProps>();
useCreateVueFlow(props);
</script>

<script lang="ts">
export default {
  name: 'VueFlowProvider',
};
</script>

<template>
  <slot />
</template>
