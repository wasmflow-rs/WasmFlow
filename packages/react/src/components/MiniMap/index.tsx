import {
  memo,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  type ComponentType,
  type CSSProperties,
  type HTMLAttributes,
  type MouseEvent as ReactMouseEvent,
} from 'react';
import {
  parsePixelValue,
  WasmMinimap,
  type MiniMapNodeRect,
  type MiniMapViewport,
  type PanelPosition,
  type XYPosition,
} from '@wasmflow-rs/system';
import { Panel } from '../ui';
import { useStoreApi } from '../../contexts';
import { useNodesStore, useOptionsStore, useViewportStore } from '../../hooks/storeHooks';
import { MiniMapNode, type MiniMapNodeProps } from './MiniMapNode';
import type { Node } from '../../types';

export type GetMiniMapNodeAttribute<NodeType extends Node = Node> = (
  node: NodeType,
) => string | undefined;

export type MiniMapNodes<NodeType extends Node = Node> = Pick<
  MiniMapProps<NodeType>,
  | 'nodeColor'
  | 'nodeStrokeColor'
  | 'nodeClassName'
  | 'nodeBorderRadius'
  | 'nodeStrokeWidth'
  | 'nodeComponent'
> & {
  onClick?: (event: MouseEvent, nodeId: string) => void;
};

export type MiniMapProps<NodeType extends Node = Node> = Omit<
  HTMLAttributes<SVGSVGElement>,
  'onClick'
> & {
  nodeColor?: string | GetMiniMapNodeAttribute<NodeType>;
  nodeStrokeColor?: string | GetMiniMapNodeAttribute<NodeType>;
  nodeClassName?: string | GetMiniMapNodeAttribute<NodeType>;
  nodeBorderRadius?: number;
  nodeStrokeWidth?: number;
  nodeComponent?: ComponentType<MiniMapNodeProps>;
  bgColor?: string;
  maskColor?: string;
  maskStrokeColor?: string;
  maskStrokeWidth?: number;
  position?: PanelPosition;
  onClick?: (event: ReactMouseEvent, position: XYPosition) => void;
  onNodeClick?: (event: ReactMouseEvent, node: NodeType) => void;
  pannable?: boolean;
  zoomable?: boolean;
  ariaLabel?: string | null;
  inversePan?: boolean;
  zoomStep?: number;
  offsetScale?: number;
  width?: number;
  height?: number;
  shapeRendering?: string;
};

const defaultWidth = 200;
const defaultHeight = 150;

const getAttrFn = <NodeType extends Node>(
  val: string | GetMiniMapNodeAttribute<NodeType> | undefined,
): GetMiniMapNodeAttribute<NodeType> => (typeof val === 'function' ? val : () => val);

function MiniMapComponent<NodeType extends Node = Node>({
  position = 'bottom-right',
  width: widthProp,
  height: heightProp,
  nodeColor,
  nodeStrokeColor,
  nodeClassName = '',
  nodeStrokeWidth,
  nodeBorderRadius = 5,
  nodeComponent: NodeComponent = MiniMapNode,
  bgColor,
  maskColor,
  maskStrokeColor,
  maskStrokeWidth,
  pannable = false,
  zoomable = false,
  ariaLabel,
  inversePan = false,
  zoomStep = 1,
  offsetScale = 5,
  shapeRendering,
  className,
  style,
  onClick,
  onNodeClick,
  ...rest
}: MiniMapProps<NodeType>) {
  const store = useStoreApi<NodeType>();
  const svgRef = useRef<SVGSVGElement>(null);
  const controllerRef = useRef<WasmMinimap | null>(null);
  const viewScaleRef = useRef(1);

  const nodeVersion = useNodesStore((s) => s.version);
  const transform = useViewportStore((s) => s.transform);
  const rfId = useOptionsStore((s) => s.rfId);
  const ariaLabelConfig = useOptionsStore((s) => s.ariaLabelConfig);

  const elementWidth = widthProp ?? parsePixelValue(style?.width, defaultWidth);
  const elementHeight = heightProp ?? parsePixelValue(style?.height, defaultHeight);

  // Cache MiniMap node rects across pan/zoom frames; recompute viewport/mask in O(1).
  const minimapNodes = useMemo(
    () => {
      void nodeVersion;
      return store.engine.getMiniMapNodes() as MiniMapNodeRect[];
    },
    [store, nodeVersion],
  );
  const layout = store.engine.computeMiniMapViewport(
    elementWidth,
    elementHeight,
    offsetScale,
  ) as MiniMapViewport;
  viewScaleRef.current = layout.viewScale;

  void transform;

  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) {
      return;
    }
    const ctrl = new WasmMinimap(svg, store.engine);
    controllerRef.current = ctrl;
    return () => {
      ctrl.destroy();
      controllerRef.current = null;
    };
  }, [store]);

  useEffect(() => {
    controllerRef.current?.update({
      pannable,
      zoomable,
      inversePan,
      zoomStep,
      getViewScale: () => viewScaleRef.current,
      onViewportChange: (vp) => store.setViewportState(vp),
    });
  }, [pannable, zoomable, inversePan, zoomStep, store]);

  const nodeColorFn = getAttrFn<NodeType>(nodeColor);
  const nodeStrokeColorFn = getAttrFn<NodeType>(nodeStrokeColor);
  const nodeClassNameFn = getAttrFn<NodeType>(nodeClassName);

  const resolvedShapeRendering =
    shapeRendering ??
    (typeof window === 'undefined' ||
    ('chrome' in window && Boolean((window as { chrome?: unknown }).chrome))
      ? 'crispEdges'
      : 'geometricPrecision');

  const resolvedAriaLabel =
    ariaLabel === undefined ? ariaLabelConfig['minimap.ariaLabel'] : ariaLabel;
  const labelledBy = `wasm-flow__minimap-desc-${rfId}`;

  const handleNodeClick = useCallback(
    (event: ReactMouseEvent, nodeId: string) => {
      if (!onNodeClick) {
        return;
      }
      event.stopPropagation();
      const internal = store.nodesStore.getState().nodeLookup.get(nodeId);
      const userNode =
        internal?.internals.userNode ??
        store.nodesStore.getState().nodes.find((n) => n.id === nodeId);
      if (userNode) {
        onNodeClick(event, userNode);
      }
    },
    [onNodeClick, store],
  );

  return (
    <Panel
      position={position}
      className={['wasm-flow__minimap', className].filter(Boolean).join(' ')}
      style={
        {
          ...style,
          '--xy-minimap-background-color-props': typeof bgColor === 'string' ? bgColor : undefined,
          '--xy-minimap-mask-background-color-props':
            typeof maskColor === 'string' ? maskColor : undefined,
          '--xy-minimap-mask-stroke-color-props':
            typeof maskStrokeColor === 'string' ? maskStrokeColor : undefined,
          '--xy-minimap-mask-stroke-width-props':
            typeof maskStrokeWidth === 'number' ? maskStrokeWidth * layout.viewScale : undefined,
          '--xy-minimap-node-background-color-props':
            typeof nodeColor === 'string' ? nodeColor : undefined,
          '--xy-minimap-node-stroke-color-props':
            typeof nodeStrokeColor === 'string' ? nodeStrokeColor : undefined,
          '--xy-minimap-node-stroke-width-props':
            typeof nodeStrokeWidth === 'number' ? nodeStrokeWidth : undefined,
        } as CSSProperties
      }
      data-testid="wf__minimap"
    >
      <svg
        {...rest}
        ref={svgRef}
        width={elementWidth}
        height={elementHeight}
        viewBox={layout.viewBox}
        className="wasm-flow__minimap-svg"
        role="img"
        aria-labelledby={resolvedAriaLabel ? labelledBy : undefined}
        onClick={
          onClick
            ? (e) => {
                if (!svgRef.current) {
                  return;
                }
                const r = svgRef.current.getBoundingClientRect();
                const x = layout.x + (r.width ? ((e.clientX - r.left) / r.width) * layout.width : 0);
                const y = layout.y + (r.height ? ((e.clientY - r.top) / r.height) * layout.height : 0);
                onClick(e, { x, y });
              }
            : undefined
        }
      >
        {resolvedAriaLabel ? <title id={labelledBy}>{resolvedAriaLabel}</title> : null}
        {minimapNodes.map((mn) => {
          if (mn.width === 0 || mn.height === 0) {
            return null;
          }
          const internal = store.nodesStore.getState().nodeLookup.get(mn.id);
          const userNode =
            internal?.internals.userNode ??
            store.nodesStore.getState().nodes.find((n) => n.id === mn.id);
          return (
            <NodeComponent
              key={mn.id}
              id={mn.id}
              x={mn.x}
              y={mn.y}
              width={mn.width}
              height={mn.height}
              borderRadius={nodeBorderRadius}
              selected={mn.selected}
              style={userNode?.style}
              className={userNode ? nodeClassNameFn(userNode) : undefined}
              color={userNode ? nodeColorFn(userNode) : undefined}
              strokeColor={userNode ? nodeStrokeColorFn(userNode) : undefined}
              strokeWidth={nodeStrokeWidth}
              shapeRendering={resolvedShapeRendering}
              onClick={onNodeClick ? handleNodeClick : undefined}
            />
          );
        })}
        <path
          className="wasm-flow__minimap-mask"
          d={layout.maskPath}
          fillRule="evenodd"
          pointerEvents="none"
        />
      </svg>
    </Panel>
  );
}

export const MiniMap = memo(MiniMapComponent) as typeof MiniMapComponent;
export { MiniMapNode, type MiniMapNodeProps } from './MiniMapNode';
