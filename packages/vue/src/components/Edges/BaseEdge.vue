<script lang="ts" setup>
import { shallowRef, useAttrs } from 'vue';
import type { BaseEdgeProps } from '../../types';
import { isNumeric } from '../../utils/system-helpers';
import EdgeText from './EdgeText.vue';

withDefaults(defineProps<BaseEdgeProps>(), {
  interactionWidth: 20,
});

const pathEl = shallowRef<SVGPathElement | null>(null);
const interactionEl = shallowRef<SVGPathElement | null>(null);
const labelEl = shallowRef<SVGGElement | null>(null);
const attrs = useAttrs();

defineExpose({
  pathEl,
  interactionEl,
  labelEl,
});
</script>

<script lang="ts">
export default {
  name: 'BaseEdge',
  inheritAttrs: false,
};
</script>

<template>
  <path
    v-bind="attrs"
    :id="id"
    ref="pathEl"
    :d="path"
    class="wasm-flow__edge-path"
    :marker-end="markerEnd"
    :marker-start="markerStart"
  />
  <path
    v-if="interactionWidth"
    ref="interactionEl"
    fill="none"
    :d="path"
    :stroke-width="interactionWidth"
    :stroke-opacity="0"
    class="wasm-flow__edge-interaction"
  />
  <EdgeText
    v-if="label && isNumeric(labelX) && isNumeric(labelY)"
    ref="labelEl"
    :x="labelX"
    :y="labelY"
    :label="label"
    :label-show-bg="labelShowBg"
    :label-bg-style="labelBgStyle"
    :label-bg-padding="labelBgPadding"
    :label-bg-border-radius="labelBgBorderRadius"
    :label-style="labelStyle"
  />
</template>
