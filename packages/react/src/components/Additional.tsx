import { memo, useEffect, useRef, type CSSProperties } from 'react';
import {
  createMarkerIds,
  WasmMinimap,
  type MiniMapLayout,
  type PanelPosition,
  type Viewport,
} from '@wasmflow/system';
import { Panel } from './ui';
import { useStoreApi } from '../contexts';
import { useEdgesStore, useNodesStore, useOptionsStore, useViewportStore } from '../hooks';
import type { Node } from '../types';

export type BackgroundVariantType = 'dots' | 'lines' | 'cross';
export enum BackgroundVariant {
  Dots = 'dots',
  Lines = 'lines',
  Cross = 'cross',
}

export type BackgroundProps = {
  id?: string;
  variant?: BackgroundVariant | BackgroundVariantType;
  gap?: number | [number, number];
  size?: number;
  lineWidth?: number;
  offset?: number | [number, number];
  color?: string;
  bgColor?: string;
  style?: CSSProperties;
  className?: string;
};

const defaultBgSize: Record<BackgroundVariantType, number> = {
  dots: 1,
  lines: 1,
  cross: 6,
};

export const Background = memo(function Background({
  id,
  variant = BackgroundVariant.Dots,
  gap = 20,
  size,
  lineWidth = 1,
  offset = 0,
  color,
  bgColor,
  style,
  className,
}: BackgroundProps) {
  const rfId = useOptionsStore((s) => s.rfId);
  const transform = useViewportStore((s) => s.transform);

  const patternId = `pattern-${rfId}${id ?? ''}`;
  const patternSize = size ?? defaultBgSize[variant];
  const gapXY: [number, number] = Array.isArray(gap) ? gap : [gap, gap];
  const scaledGap: [number, number] = [gapXY[0] * transform[2] || 1, gapXY[1] * transform[2] || 1];
  const scaledSize = patternSize * transform[2];
  const offsetXY: [number, number] = Array.isArray(offset) ? offset : [offset, offset];
  const dims: [number, number] = variant === 'cross' ? [scaledSize, scaledSize] : scaledGap;
  const scaledOffset: [number, number] = [
    offsetXY[0] * transform[2] + dims[0] / 2,
    offsetXY[1] * transform[2] + dims[1] / 2,
  ];

  return (
    <svg
      className={['wasm-flow__background wasm-flow__container', className].filter(Boolean).join(' ')}
      style={
        {
          ...style,
          '--xy-background-color-props': bgColor,
          '--xy-background-pattern-color-props': color,
        } as CSSProperties
      }
      data-testid="wf__background"
    >
      <pattern
        id={patternId}
        x={transform[0] % scaledGap[0]}
        y={transform[1] % scaledGap[1]}
        width={scaledGap[0]}
        height={scaledGap[1]}
        patternUnits="userSpaceOnUse"
        patternTransform={`translate(${-scaledOffset[0]},${-scaledOffset[1]})`}
      >
        {variant === 'dots' && (
          <circle
            className="wasm-flow__background-pattern dots"
            cx={scaledSize / 2}
            cy={scaledSize / 2}
            r={Math.max(scaledSize / 2, 0.5)}
          />
        )}
        {variant === 'lines' && (
          <path
            className="wasm-flow__background-pattern lines"
            strokeWidth={lineWidth}
            d={`M${dims[0] / 2} 0 V${dims[1]} M0 ${dims[1] / 2} H${dims[0]}`}
          />
        )}
        {variant === 'cross' && (
          <path
            className="wasm-flow__background-pattern cross"
            strokeWidth={lineWidth}
            d={`M${dims[0] / 2} 0 V${dims[1]} M0 ${dims[1] / 2} H${dims[0]}`}
          />
        )}
      </pattern>
      <rect x="0" y="0" width="100%" height="100%" fill={`url(#${patternId})`} />
    </svg>
  );
});

export function ControlButton({
  className,
  children,
  ...rest
}: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type="button"
      className={['wasm-flow__controls-button', className].filter(Boolean).join(' ')}
      {...rest}
    >
      {children}
    </button>
  );
}

export type ControlsProps = {
  showZoom?: boolean;
  showFitView?: boolean;
  showInteractive?: boolean;
  orientation?: 'vertical' | 'horizontal';
  position?: PanelPosition;
  className?: string;
  style?: CSSProperties;
  onZoomIn?: () => void;
  onZoomOut?: () => void;
  onFitView?: () => void;
  onInteractiveChange?: (interactive: boolean) => void;
  children?: React.ReactNode;
};

export const Controls = memo(function Controls({
  showZoom = true,
  showFitView = true,
  showInteractive = true,
  orientation = 'vertical',
  position = 'bottom-left',
  className,
  style,
  onZoomIn,
  onZoomOut,
  onFitView,
  onInteractiveChange,
  children,
}: ControlsProps) {
  const store = useStoreApi();
  const zoom = useViewportStore((s) => s.viewport.zoom);
  const minZoom = useOptionsStore((s) => s.minZoom);
  const maxZoom = useOptionsStore((s) => s.maxZoom);
  const nodesDraggable = useOptionsStore((s) => s.nodesDraggable);
  const nodesConnectable = useOptionsStore((s) => s.nodesConnectable);
  const elementsSelectable = useOptionsStore((s) => s.elementsSelectable);
  const aria = useOptionsStore((s) => s.ariaLabelConfig);
  const isInteractive = nodesDraggable || nodesConnectable || elementsSelectable;

  return (
    <Panel
      position={position}
      className={['wasm-flow__controls', orientation, className].filter(Boolean).join(' ')}
      style={style}
      data-testid="wf__controls"
    >
      {showZoom && (
        <>
          <ControlButton
            aria-label={aria['controls.zoomIn.ariaLabel']}
            title={aria['controls.zoomIn.ariaLabel']}
            disabled={zoom >= maxZoom}
            onClick={() => {
              void store.optionsStore.getState().panZoom?.zoomBy(1.2, { duration: 150 });
              onZoomIn?.();
            }}
          >
            <svg viewBox="0 0 32 32"><path d="M32 18.133H18.133V32h-4.266V18.133H0v-4.266h13.867V0h4.266v13.867H32z" /></svg>
          </ControlButton>
          <ControlButton
            aria-label={aria['controls.zoomOut.ariaLabel']}
            title={aria['controls.zoomOut.ariaLabel']}
            disabled={zoom <= minZoom}
            onClick={() => {
              void store.optionsStore.getState().panZoom?.zoomBy(1 / 1.2, { duration: 150 });
              onZoomOut?.();
            }}
          >
            <svg viewBox="0 0 32 5"><path d="M0 0h32v4.2H0z" /></svg>
          </ControlButton>
        </>
      )}
      {showFitView && (
        <ControlButton
          aria-label={aria['controls.fitView.ariaLabel']}
          title={aria['controls.fitView.ariaLabel']}
          onClick={() => {
            const target = store.engine.computeFitView({}) as Viewport | undefined;
            if (target) {
              void store.optionsStore.getState().panZoom?.setViewport(target, { duration: 200 });
            }
            onFitView?.();
          }}
        >
          <svg viewBox="0 0 32 30"><path d="M3.692 4.63c0-.53.4-.938.939-.938h5.215V0H4.708C2.13 0 0 2.054 0 4.63v5.216h3.692V4.631zM27.354 0h-5.2v3.692h5.17c.53 0 .984.4.984.939v5.215H32V4.631A4.624 4.624 0 0027.354 0zm.954 24.83c0 .532-.4.94-.939.94h-5.215v3.768h5.215c2.577 0 4.631-2.13 4.631-4.707v-5.139h-3.692v5.139zm-23.677.94c-.531 0-.939-.4-.939-.94v-5.138H0v5.139c0 2.577 2.13 4.707 4.708 4.707h5.138V25.77H4.631z" /></svg>
        </ControlButton>
      )}
      {showInteractive && (
        <ControlButton
          aria-label={aria['controls.interactive.ariaLabel']}
          title={aria['controls.interactive.ariaLabel']}
          onClick={() => {
            const next = !isInteractive;
            store.optionsStore.setState({
              nodesDraggable: next,
              nodesConnectable: next,
              elementsSelectable: next,
            });
            store.syncEngineOptions();
            onInteractiveChange?.(next);
          }}
        >
          {isInteractive ? (
            <svg viewBox="0 0 25 32"><path d="M21.333 10.667H19.81V7.619C19.81 3.429 16.38 0 12.19 0c-4.114 1.828-1.37 2.133.305 2.438 1.676.305 4.42 2.59 4.42 5.181v3.048H3.047A3.056 3.056 0 000 13.714v15.238A3.056 3.056 0 003.048 32h18.285a3.056 3.056 0 003.048-3.048V13.714a3.056 3.056 0 00-3.048-3.047z" /></svg>
          ) : (
            <svg viewBox="0 0 25 32"><path d="M21.333 10.667H19.81V7.619C19.81 3.429 16.38 0 12.19 0S4.571 3.429 4.571 7.619v3.048H3.048A3.056 3.056 0 000 13.714v15.238A3.056 3.056 0 003.048 32h18.285a3.056 3.056 0 003.048-3.048V13.714a3.056 3.056 0 00-3.048-3.047zM12.19 24.533a3.056 3.056 0 01-3.047-3.047 3.056 3.056 0 013.047-3.048 3.056 3.056 0 013.048 3.048 3.056 3.056 0 01-3.048 3.047zm4.724-13.866H7.467V7.619c0-2.59 2.133-4.724 4.723-4.724 2.591 0 4.724 2.133 4.724 4.724v3.048z" /></svg>
          )}
        </ControlButton>
      )}
      {children}
    </Panel>
  );
});

export type MiniMapProps<NodeType extends Node = Node> = {
  position?: PanelPosition;
  width?: number;
  height?: number;
  nodeColor?: string | ((node: NodeType) => string);
  nodeStrokeColor?: string | ((node: NodeType) => string);
  nodeStrokeWidth?: number;
  nodeBorderRadius?: number;
  bgColor?: string;
  maskColor?: string;
  maskStrokeColor?: string;
  maskStrokeWidth?: number;
  pannable?: boolean;
  zoomable?: boolean;
  inversePan?: boolean;
  zoomStep?: number;
  offsetScale?: number;
  className?: string;
  style?: CSSProperties;
  onClick?: (event: React.MouseEvent, position: { x: number; y: number }) => void;
  onNodeClick?: (event: React.MouseEvent, node: NodeType) => void;
};

export const MiniMap = memo(function MiniMap<NodeType extends Node = Node>({
  position = 'bottom-right',
  width = 200,
  height = 150,
  nodeColor,
  nodeStrokeColor,
  nodeStrokeWidth,
  nodeBorderRadius = 5,
  bgColor,
  maskColor,
  maskStrokeColor,
  maskStrokeWidth,
  pannable = false,
  zoomable = false,
  inversePan = false,
  zoomStep = 1,
  offsetScale = 5,
  className,
  style,
  onClick,
  onNodeClick,
}: MiniMapProps<NodeType>) {
  const store = useStoreApi<NodeType>();
  const svgRef = useRef<SVGSVGElement>(null);
  const controllerRef = useRef<WasmMinimap | null>(null);
  const viewScaleRef = useRef(1);

  const nodeVersion = useNodesStore((s) => s.version);
  const transform = useViewportStore((s) => s.transform);
  const rfId = useOptionsStore((s) => s.rfId);
  const ariaLabel = useOptionsStore((s) => s.ariaLabelConfig['minimap.ariaLabel']);

  // Compute entire MiniMap layout in Rust/WASM
  const layout = store.engine.computeMiniMapLayout(width, height, offsetScale) as MiniMapLayout;
  viewScaleRef.current = layout.viewScale;

  // Keep reactive deps active
  void nodeVersion;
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

  const labelledBy = `wasm-flow__minimap-desc-${rfId}`;

  return (
    <Panel
      position={position}
      className={['wasm-flow__minimap', className].filter(Boolean).join(' ')}
      style={
        {
          ...style,
          '--xy-minimap-background-color-props': bgColor,
          '--xy-minimap-mask-background-color-props': maskColor,
          '--xy-minimap-mask-stroke-color-props': maskStrokeColor,
          '--xy-minimap-mask-stroke-width-props':
            maskStrokeWidth !== undefined ? maskStrokeWidth * layout.viewScale : undefined,
        } as CSSProperties
      }
      data-testid="wf__minimap"
    >
      <svg
        ref={svgRef}
        width={width}
        height={height}
        viewBox={layout.viewBox}
        className="wasm-flow__minimap-svg"
        role="img"
        aria-labelledby={labelledBy}
        onClick={(e) => {
          if (!onClick || !svgRef.current) {
            return;
          }
          const r = svgRef.current.getBoundingClientRect();
          const x = layout.x + ((e.clientX - r.left) / r.width) * layout.width;
          const y = layout.y + ((e.clientY - r.top) / r.height) * layout.height;
          onClick(e, { x, y });
        }}
      >
        <title id={labelledBy}>{ariaLabel}</title>
        {layout.nodes.map((mn) => {
          const userNode = store.nodesStore.getState().nodes.find((n) => n.id === mn.id);
          const fill =
            typeof nodeColor === 'function' && userNode ? nodeColor(userNode) : typeof nodeColor === 'string' ? nodeColor : undefined;
          const stroke =
            typeof nodeStrokeColor === 'function' && userNode
              ? nodeStrokeColor(userNode)
              : typeof nodeStrokeColor === 'string'
                ? nodeStrokeColor
                : undefined;
          return (
            <rect
              key={mn.id}
              x={mn.x}
              y={mn.y}
              width={mn.width}
              height={mn.height}
              rx={nodeBorderRadius}
              ry={nodeBorderRadius}
              className={`wasm-flow__minimap-node ${mn.selected ? 'selected' : ''}`}
              fill={fill}
              stroke={stroke}
              strokeWidth={nodeStrokeWidth}
              onClick={
                onNodeClick && userNode
                  ? (e) => {
                      e.stopPropagation();
                      onNodeClick(e, userNode);
                    }
                  : undefined
              }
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
});

export function MarkerDefinitions() {
  const edges = useEdgesStore((s) => s.edges);
  const rfId = useOptionsStore((s) => s.rfId);
  const defaultColor = useOptionsStore((s) => s.defaultMarkerColor);

  const markers = createMarkerIds(edges, { id: rfId, defaultColor });
  if (!markers.length) {
    return null;
  }

  return (
    <svg className="wasm-flow__marker" aria-hidden="true" style={{ position: 'absolute', top: 0, left: 0, width: 0, height: 0 }}>
      <defs>
        {markers.map((m) => (
          <marker
            key={m.id}
            id={m.id}
            className="wasm-flow__arrowhead"
            markerWidth={m.width ?? 12.5}
            markerHeight={m.height ?? 12.5}
            viewBox="-10 -10 20 20"
            markerUnits={m.markerUnits ?? 'strokeWidth'}
            orient={m.orient ?? 'auto-start-reverse'}
            refX="0"
            refY="0"
          >
            {m.type === 'arrowclosed' ? (
              <polyline
                className="arrowclosed"
                style={{
                  strokeWidth: m.strokeWidth ?? 1,
                  stroke: m.color ?? undefined,
                  fill: m.color ?? undefined,
                }}
                strokeLinecap="round"
                strokeLinejoin="round"
                points="-5,-4 0,0 -5,4 -5,-4"
              />
            ) : (
              <polyline
                style={{
                  strokeWidth: m.strokeWidth ?? 1,
                  stroke: m.color ?? undefined,
                  fill: 'none',
                }}
                strokeLinecap="round"
                strokeLinejoin="round"
                points="-5,-4 0,0 -5,4"
              />
            )}
          </marker>
        ))}
      </defs>
    </svg>
  );
}
