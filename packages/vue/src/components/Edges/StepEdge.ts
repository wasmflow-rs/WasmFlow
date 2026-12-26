import { getStepPath, Position } from '@wasmflow-rs/system';
import { defineComponent } from 'vue';
import type { StepEdgeProps } from '../../types';
import { baseEdgeProps, createBaseEdgeRenderer } from './utils';

const StepEdge = defineComponent<StepEdgeProps>({
  name: 'StepEdge',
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
    'offset',
    'markerEnd',
    'markerStart',
    'interactionWidth',
  ],
  setup(props, { attrs }) {
    const renderBaseEdge = createBaseEdgeRenderer();

    return () => {
      const [path, labelX, labelY] = getStepPath({
        sourceX: props.sourceX,
        sourceY: props.sourceY,
        targetX: props.targetX,
        targetY: props.targetY,
        sourcePosition: props.sourcePosition ?? Position.Bottom,
        targetPosition: props.targetPosition ?? Position.Top,
        offset: props.offset,
      });

      return renderBaseEdge({ path, labelX, labelY, ...baseEdgeProps(props, attrs) });
    };
  },
});

export default StepEdge;
