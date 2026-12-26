import { memo, useEffect, useRef, type CSSProperties, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import {
  getEdgeToolbarTransform,
  getNodeToolbarTransform,
  Position,
  ResizeControlVariant,
  WasmResizer,
  XY_RESIZER_HANDLE_POSITIONS,
  XY_RESIZER_LINE_POSITIONS,
  type Align,
  type ControlLinePosition,
  type ControlPosition,
  type EdgeToolbarAlignX,
  type EdgeToolbarAlignY,
  type OnResize,
  type OnResizeEnd,
  type OnResizeStart,
  type ResizeControlDirection,
  type ShouldResize,
} from '@wasmflow-rs/system';
import { useNodeId, useStoreApi } from '../contexts';
import { useNodesStore, useOptionsStore, useViewportStore } from '../hooks';

export type NodeResizeControlProps = {
  nodeId?: string;
  position?: ControlPosition;
  variant?: ResizeControlVariant;
  className?: string;
  style?: CSSProperties;
  color?: string;
  minWidth?: number;
  minHeight?: number;
  maxWidth?: number;
  maxHeight?: number;
  keepAspectRatio?: boolean;
  resizeDirection?: ResizeControlDirection;
  autoScale?: boolean;
  shouldResize?: ShouldResize;
  onResizeStart?: OnResizeStart;
  onResize?: OnResize;
  onResizeEnd?: OnResizeEnd;
  children?: ReactNode;
};

export type ResizeControlProps = NodeResizeControlProps;

export type ResizeControlLineProps = Omit<
  NodeResizeControlProps,
  'variant' | 'position' | 'resizeDirection'
> & {
  position?: ControlLinePosition;
};

export type NodeResizerProps = Omit<
  NodeResizeControlProps,
  'variant' | 'position' | 'className' | 'style' | 'children'
> & {
  isVisible?: boolean;
  handleClassName?: string;
  handleStyle?: CSSProperties;
  lineClassName?: string;
  lineStyle?: CSSProperties;
};

const defaultResizePos: Record<ResizeControlVariant, ControlPosition> = {
  [ResizeControlVariant.Handle]: 'bottom-right',
  [ResizeControlVariant.Line]: 'right',
};

export const NodeResizeControl = memo(function NodeResizeControl({
  nodeId,
  position,
  variant = ResizeControlVariant.Handle,
  className,
  style,
  color,
  minWidth = 10,
  minHeight = 10,
  maxWidth = Number.MAX_VALUE,
  maxHeight = Number.MAX_VALUE,
  keepAspectRatio = false,
  resizeDirection,
  autoScale = true,
  shouldResize,
  onResizeStart,
  onResize,
  onResizeEnd,
  children,
}: NodeResizeControlProps) {
  const ctxNodeId = useNodeId();
  const id = nodeId ?? ctxNodeId;
  const store = useStoreApi();
  const ref = useRef<HTMLDivElement>(null);
  const resizerRef = useRef<WasmResizer | null>(null);
  const zoom = useViewportStore((s) => s.transform[2]);
  const controlPosition = position ?? defaultResizePos[variant];
  const isHandle = variant === ResizeControlVariant.Handle;

  useEffect(() => {
    const el = ref.current;
    if (!el || !id) {
      return;
    }
    if (!resizerRef.current) {
      resizerRef.current = new WasmResizer(el, store.engine);
    }
    resizerRef.current.update({
      nodeId: id,
      controlPosition,
      minWidth,
      maxWidth,
      minHeight,
      maxHeight,
      keepAspectRatio,
      resizeDirection,
      getPaneElement: () => store.optionsStore.getState().paneNode,
      onChanges: (changes) => store.emitNodeChanges(changes),
      shouldResize,
      onResizeStart,
      onResize,
      onResizeEnd,
    });
  }, [
    id,
    controlPosition,
    minWidth,
    maxWidth,
    minHeight,
    maxHeight,
    keepAspectRatio,
    resizeDirection,
    shouldResize,
    onResizeStart,
    onResize,
    onResizeEnd,
    store,
  ]);

  useEffect(() => {
    return () => {
      resizerRef.current?.destroy();
      resizerRef.current = null;
    };
  }, []);

  const scale = isHandle && autoScale ? `${Math.max(1 / zoom, 1)}` : undefined;
  const colorProp = isHandle ? 'backgroundColor' : 'borderColor';

  return (
    <div
      ref={ref}
      className={['wasm-flow__resize-control', 'nodrag', 'nopan', ...controlPosition.split('-'), variant, className]
        .filter(Boolean)
        .join(' ')}
      style={{
        ...style,
        scale,
        ...(color ? { [colorProp]: color } : {}),
      }}
    >
      {children}
    </div>
  );
});

export function ResizeControlLine(props: ResizeControlLineProps) {
  return <NodeResizeControl {...props} variant={ResizeControlVariant.Line} />;
}

export const NodeResizer = memo(function NodeResizer({
  isVisible = true,
  nodeId,
  color,
  handleClassName,
  handleStyle,
  lineClassName,
  lineStyle,
  minWidth,
  minHeight,
  maxWidth,
  maxHeight,
  keepAspectRatio,
  autoScale,
  shouldResize,
  onResizeStart,
  onResize,
  onResizeEnd,
}: NodeResizerProps) {
  if (!isVisible) {
    return null;
  }

  return (
    <>
      {XY_RESIZER_LINE_POSITIONS.map((pos) => (
        <NodeResizeControl
          key={pos}
          nodeId={nodeId}
          position={pos}
          variant={ResizeControlVariant.Line}
          color={color}
          className={lineClassName}
          style={lineStyle}
          minWidth={minWidth}
          minHeight={minHeight}
          maxWidth={maxWidth}
          maxHeight={maxHeight}
          keepAspectRatio={keepAspectRatio}
          autoScale={autoScale}
          shouldResize={shouldResize}
          onResizeStart={onResizeStart}
          onResize={onResize}
          onResizeEnd={onResizeEnd}
        />
      ))}
      {XY_RESIZER_HANDLE_POSITIONS.map((pos) => (
        <NodeResizeControl
          key={pos}
          nodeId={nodeId}
          position={pos}
          variant={ResizeControlVariant.Handle}
          color={color}
          className={handleClassName}
          style={handleStyle}
          minWidth={minWidth}
          minHeight={minHeight}
          maxWidth={maxWidth}
          maxHeight={maxHeight}
          keepAspectRatio={keepAspectRatio}
          autoScale={autoScale}
          shouldResize={shouldResize}
          onResizeStart={onResizeStart}
          onResize={onResize}
          onResizeEnd={onResizeEnd}
        />
      ))}
    </>
  );
});

export type NodeToolbarProps = {
  nodeId?: string | string[];
  isVisible?: boolean;
  position?: Position;
  offset?: number;
  align?: Align;
  className?: string;
  style?: CSSProperties;
  children?: ReactNode;
};

export const NodeToolbar = memo(function NodeToolbar({
  nodeId,
  isVisible,
  position = Position.Top,
  offset = 10,
  align = 'center',
  className,
  style,
  children,
}: NodeToolbarProps) {
  const ctxNodeId = useNodeId();
  const domNode = useOptionsStore((s) => s.domNode);
  const viewport = useViewportStore((s) => s.viewport);
  const nodeLookup = useNodesStore((s) => s.nodeLookup);
  const portalTarget = domNode?.querySelector('.wasm-flow__renderer') ?? null;

  const ids = nodeId ? (Array.isArray(nodeId) ? nodeId : [nodeId]) : ctxNodeId ? [ctxNodeId] : [];
  const targetNodes = ids
    .map((id) => nodeLookup.get(id))
    .filter((n): n is NonNullable<typeof n> => Boolean(n));

  if (!targetNodes.length || !portalTarget) {
    return null;
  }

  const visible = isVisible ?? (targetNodes.length === 1 && Boolean(targetNodes[0].selected));
  if (!visible) {
    return null;
  }

  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const n of targetNodes) {
    const x = n.internals.positionAbsolute.x;
    const y = n.internals.positionAbsolute.y;
    const w = n.measured.width ?? n.width ?? n.initialWidth ?? 0;
    const h = n.measured.height ?? n.height ?? n.initialHeight ?? 0;
    minX = Math.min(minX, x);
    minY = Math.min(minY, y);
    maxX = Math.max(maxX, x + w);
    maxY = Math.max(maxY, y + h);
  }

  const transform = getNodeToolbarTransform(
    { x: minX, y: minY, width: maxX - minX, height: maxY - minY },
    viewport,
    position,
    offset,
    align,
  );

  return createPortal(
    <div
      className={['wasm-flow__node-toolbar', 'nopan', 'nodrag', className].filter(Boolean).join(' ')}
      style={{
        position: 'absolute',
        top: 0,
        left: 0,
        zIndex: 10,
        transform,
        pointerEvents: 'all',
        ...style,
      }}
      data-id={ids.join(' ')}
    >
      {children}
    </div>,
    portalTarget,
  );
});

export type EdgeToolbarProps = {
  edgeId: string;
  x: number;
  y: number;
  isVisible?: boolean;
  alignX?: EdgeToolbarAlignX;
  alignY?: EdgeToolbarAlignY;
  className?: string;
  style?: CSSProperties;
  children?: ReactNode;
};

export const EdgeToolbar = memo(function EdgeToolbar({
  edgeId,
  x,
  y,
  isVisible,
  alignX = 'center',
  alignY = 'center',
  className,
  style,
  children,
}: EdgeToolbarProps) {
  const domNode = useOptionsStore((s) => s.domNode);
  const zoom = useViewportStore((s) => s.viewport.zoom);
  const portalTarget = domNode?.querySelector('.wasm-flow__edgelabel-renderer') ?? null;

  if (!portalTarget || isVisible === false) {
    return null;
  }

  const transform = getEdgeToolbarTransform(x, y, zoom, alignX, alignY);

  return createPortal(
    <div
      className={['wasm-flow__edge-toolbar', 'nopan', 'nodrag', className].filter(Boolean).join(' ')}
      data-id={edgeId}
      style={{
        position: 'absolute',
        top: 0,
        left: 0,
        transform,
        transformOrigin: '0 0',
        pointerEvents: 'all',
        ...style,
      }}
    >
      {children}
    </div>,
    portalTarget,
  );
});
