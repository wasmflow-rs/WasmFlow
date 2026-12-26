import { getSmoothStepPath, Position } from '@wasmflow-rs/system';
import { defineComponent } from 'vue';
import type { SmoothStepEdgeProps } from '../../types';
import { baseEdgeProps, createBaseEdgeRenderer } from './utils';

const SmoothStepEdge = defineComponent<SmoothStepEdgeProps>({
  name: 'SmoothStepEdge',
  inheritAttrs: false,
  props: [
    'sourcePosition',
    'targetPosition',
    'label',
    'labelStyle',
    'labelShowBg',
    'labelBgStyle',
    'labelBgPadding',
    'labelBgBorderRadius',
    'sourceY',
    'sourceX',
    'targetX',
    'targetY',
    'borderRadius',
    'offset',
    'stepPosition',
    'markerEnd',
    'markerStart',
    'interactionWidth',
  ],
  setup(props, { attrs }) {
    const renderBaseEdge = createBaseEdgeRenderer();

    return () => {
      const [path, labelX, labelY] = getSmoothStepPath({
        sourceX: props.sourceX,
        sourceY: props.sourceY,
        targetX: props.targetX,
        targetY: props.targetY,
        sourcePosition: props.sourcePosition ?? Position.Bottom,
        targetPosition: props.targetPosition ?? Position.Top,
        borderRadius: props.borderRadius,
        offset: props.offset,
        stepPosition: props.stepPosition,
      });

      return renderBaseEdge({ path, labelX, labelY, ...baseEdgeProps(props, attrs) });
    };
  },
});

export default SmoothStepEdge;
