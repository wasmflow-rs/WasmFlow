import { getMarkerId, type Connection, type HandleType, type Position } from '@wasmflow-rs/system';
import { computed, defineComponent, h, provide, shallowRef } from 'vue';
import { useHandle, useVueFlow, useVueFlowStore } from '../../composables';
import { EdgeId, EdgeRef } from '../../context';
import type { InternalNode, MouseTouchEvent, VueFinalConnectionState } from '../../types';
import BezierEdge from './BezierEdge';
import EdgeAnchor from './EdgeAnchor';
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

function reconnectAnchor(
  type: HandleType,
  position: Position,
  centerX: number,
  centerY: number,
  radius: number,
  onMousedown: (event: MouseEvent) => void,
  onTouchstart: (event: TouchEvent) => void,
  onMouseenter: () => void,
  onMouseout: () => void,
) {
  return h(
    'g',
    { onMousedown, onTouchstart, onMouseenter, onMouseout },
    h(EdgeAnchor, { position, centerX, centerY, radius, type, 'data-type': type }),
  );
}

const EdgeWrapper = defineComponent({
  name: 'EdgeWrapper',
  props: {
    id: { type: String, required: true },
  },
  setup(props) {
    const store = useVueFlowStore();
    const { emits, addSelectedEdges, removeSelectedEdges } = useVueFlow();
    const edgeEl = shallowRef<SVGGElement | null>(null);
    const isValidConnection = computed(() => store.isValidConnection ?? null);
    const mouseOver = shallowRef(false);
    const updating = shallowRef(false);
    const nodeId = shallowRef('');
    const handleId = shallowRef<string | null>(null);
    const reconnectHandleType = shallowRef<HandleType>('source');

    provide(EdgeId, props.id);
    provide(EdgeRef, edgeEl);

    const edge = computed(() => store.edgeLookup.get(props.id));
    const geometry = computed(() => store.edgeGeometries.get(props.id));
    const hasReconnectListener = computed(() =>
      Boolean(
        emits.reconnect.hasListeners?.() ||
        emits.reconnectStart.hasListeners?.() ||
        emits.reconnectEnd.hasListeners?.(),
      ),
    );

    const { handlePointerDown } = useHandle({
      nodeId,
      handleId,
      type: reconnectHandleType,
      isValidConnection,
      reconnectHandleType,
      onReconnectStart: (event: MouseTouchEvent) => {
        const e = edge.value;
        if (!e) return;
        updating.value = true;
        emits.reconnectStart.trigger({ event, edge: e, handleType: reconnectHandleType.value });
      },
      onReconnect: (_event: MouseTouchEvent, connection: Connection) => {
        const e = edge.value;
        if (!e) return;
        emits.reconnect.trigger({ oldEdge: e, newConnection: connection });
      },
      onReconnectEnd: (event: MouseTouchEvent, connectionState: VueFinalConnectionState<InternalNode>) => {
        const e = edge.value;
        updating.value = false;
        if (!e) return;
        emits.reconnectEnd.trigger({ event, edge: e, handleType: reconnectHandleType.value, connectionState });
      },
    });

    function handleReconnect(event: MouseEvent | TouchEvent, isSourceHandle: boolean) {
      const isMouse = typeof MouseEvent !== 'undefined' && event instanceof MouseEvent;
      if (isMouse && event.button !== 0) {
        return;
      }
      const current = edge.value;
      if (!current) {
        return;
      }
      nodeId.value = isSourceHandle ? current.target : current.source;
      handleId.value = (isSourceHandle ? current.targetHandle : current.sourceHandle) ?? null;
      reconnectHandleType.value = isSourceHandle ? 'target' : 'source';
      handlePointerDown(event);
    }

    return () => {
      const e = edge.value;
      const g = geometry.value;
      if (!e || e.hidden || !g) {
        return null;
      }

      const typeName = e.type ?? 'default';
      const EdgeComp = store.edgeTypes[typeName] ?? builtinEdgeMap[typeName] ?? BezierEdge;
      const selectable = e.selectable ?? store.elementsSelectable;
      const isReconnectable = e.reconnectable ?? store.edgesReconnectable;
      const reconnectable = hasReconnectListener.value ? isReconnectable : false;
      const focusable = e.focusable ?? store.edgesFocusable;
      const markerStartId = e.markerStart ? getMarkerId(e.markerStart, store.id) : '';
      const markerEndId = e.markerEnd ? getMarkerId(e.markerEnd, store.id) : '';
      const resolvedStyle = typeof e.style === 'function' ? e.style(e) : e.style;
      const extraClass = typeof e.class === 'string' ? e.class : e.className;

      const onClick = (event: MouseEvent) => {
        if (selectable) {
          store.nodesSelectionActive = false;
          if (e.selected && store.multiSelectionActive) {
            removeSelectedEdges([e.id]);
            edgeEl.value?.blur();
          } else {
            addSelectedEdges([e.id]);
          }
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
        if (store.disableKeyboardA11y || !selectable) return;
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          addSelectedEdges([e.id]);
        } else if (event.key === 'Escape') {
          edgeEl.value?.blur();
          removeSelectedEdges([e.id]);
        }
      };

      const sourceAnchor =
        reconnectable === true || reconnectable === 'source'
          ? reconnectAnchor(
              'source',
              g.position.sourcePosition,
              g.position.sourceX,
              g.position.sourceY,
              store.reconnectRadius,
              (evt) => handleReconnect(evt, true),
              (evt) => handleReconnect(evt, true),
              () => {
                mouseOver.value = true;
              },
              () => {
                mouseOver.value = false;
              },
            )
          : null;

      const targetAnchor =
        reconnectable === true || reconnectable === 'target'
          ? reconnectAnchor(
              'target',
              g.position.targetPosition,
              g.position.targetX,
              g.position.targetY,
              store.reconnectRadius,
              (evt) => handleReconnect(evt, false),
              (evt) => handleReconnect(evt, false),
              () => {
                mouseOver.value = true;
              },
              () => {
                mouseOver.value = false;
              },
            )
          : null;

      return h(
        'g',
        {
          ref: edgeEl,
          'data-id': e.id,
          'data-testid': `wasm-flow__edge-${e.id}`,
          tabindex: focusable ? 0 : undefined,
          role: focusable ? 'group' : 'img',
          'aria-roledescription': 'edge',
          'aria-label': e.ariaLabel === null ? undefined : (e.ariaLabel ?? `Edge from ${e.source} to ${e.target}`),
          'aria-describedby': focusable ? `wasm-flow__edge-desc-${store.id}` : undefined,
          class: [
            'wasm-flow__edge',
            `wasm-flow__edge-${typeName}`,
            store.noPanClassName,
            {
              updating: mouseOver.value,
              selected: e.selected,
              animated: e.animated,
              selectable,
              inactive: !selectable,
            },
            e.class && typeof e.class !== 'string' ? e.class : undefined,
            extraClass,
          ],
          style: { zIndex: g.zIndex },
          ...e.domAttributes,
          onClick,
          onDblclick: onDblClick,
          onMouseenter: onMouseEnter,
          onMousemove: onMouseMove,
          onMouseleave: onMouseLeave,
          onContextmenu: onContextMenu,
          onKeydown: focusable ? onKeyDown : undefined,
        },
        [
          updating.value
            ? null
            : h(EdgeComp, {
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
                reconnectable: isReconnectable,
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
          sourceAnchor,
          targetAnchor,
        ],
      );
    };
  },
});

export default EdgeWrapper;
