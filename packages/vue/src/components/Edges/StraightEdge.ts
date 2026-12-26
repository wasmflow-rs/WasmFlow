import { getStraightPath } from '@wasmflow-rs/system';
import { defineComponent } from 'vue';
import type { StraightEdgeProps } from '../../types';
import { baseEdgeProps, createBaseEdgeRenderer } from './utils';

const StraightEdge = defineComponent<StraightEdgeProps>({
  name: 'StraightEdge',
  inheritAttrs: false,
  props: [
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
    'markerEnd',
    'markerStart',
    'interactionWidth',
  ],
  setup(props, { attrs }) {
    const renderBaseEdge = createBaseEdgeRenderer();

    return () => {
      const [path, labelX, labelY] = getStraightPath({
        sourceX: props.sourceX,
        sourceY: props.sourceY,
        targetX: props.targetX,
        targetY: props.targetY,
      });

      return renderBaseEdge({ path, labelX, labelY, ...baseEdgeProps(props, attrs) });
    };
  },
});

export default StraightEdge;
