<script lang="ts" setup>
import { storeToRefs, useVueFlow, useVueFlowStore } from '../../composables';

const { id } = useVueFlow();
const { ariaLabelConfig, ariaLiveMessage, disableKeyboardA11y } = storeToRefs(useVueFlowStore());
</script>

<script lang="ts">
export default {
  name: 'A11yDescriptions',
};
</script>

<template>
  <div
    :id="`wasm-flow__node-desc-${id}`"
    style="display: none"
  >
    {{
      disableKeyboardA11y
        ? ariaLabelConfig['node.a11yDescription.keyboardDisabled']
        : ariaLabelConfig['node.a11yDescription.default']
    }}
  </div>
  <div
    :id="`wasm-flow__edge-desc-${id}`"
    style="display: none"
  >
    {{ ariaLabelConfig['edge.a11yDescription.default'] }}
  </div>
  <div
    v-if="!disableKeyboardA11y"
    :id="`wasm-flow__aria-live-${id}`"
    aria-live="assertive"
    aria-atomic="true"
    style="position: absolute; width: 1px; height: 1px; margin: -1px; border: 0; padding: 0; overflow: hidden; clip: rect(0px, 0px, 0px, 0px)"
  >
    {{ ariaLiveMessage }}
  </div>
</template>
