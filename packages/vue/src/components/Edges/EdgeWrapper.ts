import { getMarkerId } from '@wasmflow/system';
import { computed, defineComponent, h, provide, shallowRef } from 'vue';
import { useVueFlow, useVueFlowStore } from '../../composables';
import { EdgeId, EdgeRef } from '../../context';
import BezierEdge from './BezierEdge';
import SimpleBezierEdge from './SimpleBezierEdge';
import SmoothStepEdge from './SmoothStepEdge';
import StepEdge from './StepEdge';
import StraightEdge from './StraightEdge';

const builtinEdgeMap: Record<string, any> = {
  default: BezierEdge,
  straight: StraightEdge,
  step: StepEdge,
  smoothstep: SmoothStepEdge,
  simplebezier: SimpleBezierEdge,
};

const EdgeWrapper = defineComponent({
  name: 'EdgeWrapper',
  props: {
    id: { type: String, required: true },
  },
  setup(props) {
    const store = useVueFlowStore();
    const { emits, addSelectedEdges, removeSelectedEdges } = useVueFlow();
    const edgeEl = shallowRef<SVGGElement | null>(null);

    provide(EdgeId, props.id);
    provide(EdgeRef, edgeEl);

    const edge = computed(() => store.edgeLookup.get(props.id));
    const geometry = computed(() => store.edgeGeometries.get(props.id));

    return () => {
      const e = edge.value;
      const g = geometry.value;
      if (!e || e.hidden || !g) {
        return null;
      }

      const typeName = e.type ?? 'default';
      const EdgeComp = store.edgeTypes[typeName] ?? builtinEdgeMap[typeName] ?? BezierEdge;
      const selectable = e.selectable ?? store.elementsSelectable;
      const focusable = store.edgesFocusable;
      const markerStartId = e.markerStart ? getMarkerId(e.markerStart, store.id) : '';
      const markerEndId = e.markerEnd ? getMarkerId(e.markerEnd, store.id) : '';
      const resolvedStyle = typeof e.style === 'function' ? e.style(e) : e.style;
      const extraClass = typeof e.class === 'string' ? e.class : e.className;

      const onClick = (event: MouseEvent) => {
        if (selectable) {
          addSelectedEdges([e.id]);
        }
        emits.edgeClick.trigger({ event, edge: e });
      };

      const onDblClick = (event: MouseEvent) => {
        emits.edgeDoubleClick.trigger({ event, edge: e });
      };

      const onMouseEnter = (event: MouseEvent) => {
        emits.edgeMouseEnter.trigger({ event, edge: e });
      };

      const onMouseMove = (event: MouseEvent) => {
        emits.edgeMouseMove.trigger({ event, edge: e });
      };

      const onMouseLeave = (event: MouseEvent) => {
        emits.edgeMouseLeave.trigger({ event, edge: e });
      };

      const onContextMenu = (event: MouseEvent) => {
        emits.edgeContextMenu.trigger({ event, edge: e });
      };

      const onKeyDown = (event: KeyboardEvent) => {
        if (!selectable) return;
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          addSelectedEdges([e.id]);
        } else if (event.key === 'Escape') {
          removeSelectedEdges([e.id]);
        }
      };

      return h(
        'g',
        {
          ref: edgeEl,
          'data-id': e.id,
          'data-testid': `wasm-flow__edge-${e.id}`,
          tabindex: focusable ? 0 : undefined,
          role: 'group',
          'aria-label': e.ariaLabel ?? `Edge from ${e.source} to ${e.target}`,
          'aria-describedby': `wasm-flow__edge-desc-${store.id}`,
          class: [
            'wasm-flow__edge',
            `wasm-flow__edge-${typeName}`,
            store.noPanClassName,
            {
              selected: e.selected,
              animated: e.animated,
              selectable,
              inactive: !selectable,
            },
            e.class && typeof e.class !== 'string' ? e.class : undefined,
            extraClass,
          ],
          style: { zIndex: g.zIndex },
          onClick,
          onDblclick: onDblClick,
          onMouseenter: onMouseEnter,
          onMousemove: onMouseMove,
          onMouseleave: onMouseLeave,
          onContextmenu: onContextMenu,
          onKeydown: onKeyDown,
        },
        [
          h(EdgeComp, {
            id: e.id,
            source: e.source,
            target: e.target,
            sourceHandleId: e.sourceHandle ?? null,
            targetHandleId: e.targetHandle ?? null,
            sourceX: g.position.sourceX,
            sourceY: g.position.sourceY,
            targetX: g.position.targetX,
            targetY: g.position.targetY,
            sourcePosition: g.position.sourcePosition,
            targetPosition: g.position.targetPosition,
            type: typeName,
            data: e.data,
            selected: e.selected,
            animated: e.animated,
            deletable: e.deletable,
            selectable,
            reconnectable: e.reconnectable,
            label: e.label,
            labelStyle: e.labelStyle,
            labelShowBg: e.labelShowBg,
            labelBgStyle: e.labelBgStyle,
            labelBgPadding: e.labelBgPadding,
            labelBgBorderRadius: e.labelBgBorderRadius,
            style: resolvedStyle,
            markerStart: markerStartId ? `url(#${markerStartId})` : undefined,
            markerEnd: markerEndId ? `url(#${markerEndId})` : undefined,
            interactionWidth: e.interactionWidth,
            pathOptions: e.pathOptions,
          }),
        ],
      );
    };
  },
});

export default EdgeWrapper;
