import { memo, useEffect, useRef, useState } from 'react';
import {
  getBezierPath,
  getSimpleBezierPath,
  getSmoothStepPath,
  getStepPath,
  getStraightPath,
  type Position,
  type Rect,
} from '@wasmflow-rs/system';
import type { BaseEdgeProps, EdgeProps, EdgeTextProps } from '../types';

const defaultLabelBgPadding: [number, number] = [2, 4];

function EdgeTextComponent({
  x,
  y,
  label,
  labelStyle,
  labelShowBg = true,
  labelBgStyle,
  labelBgPadding = defaultLabelBgPadding,
  labelBgBorderRadius = 2,
  children,
  className,
  ...rest
}: EdgeTextProps) {
  const [edgeTextBbox, setEdgeTextBbox] = useState<Rect>({ x: 1, y: 0, width: 0, height: 0 });
  const edgeTextRef = useRef<SVGTextElement | null>(null);

  useEffect(() => {
    const el = edgeTextRef.current;
    if (!el || !label) {
      return;
    }
    if (typeof el.getBBox === 'function') {
      try {
        const textBbox = el.getBBox();
        setEdgeTextBbox({
          x: textBbox.x,
          y: textBbox.y,
          width: textBbox.width,
          height: textBbox.height,
        });
        return;
      } catch {
        // Fall through to deterministic estimate in environments without SVG layout (e.g., jsdom).
      }
    }
    const text = typeof label === 'string' || typeof label === 'number' ? String(label) : null;
    setEdgeTextBbox({
      x: 0,
      y: 0,
      width: text ? Math.max(text.length * 6.2, 1) : 48,
      height: 14,
    });
  }, [label]);

  if (!label) {
    return null;
  }

  return (
    <g
      transform={`translate(${x - edgeTextBbox.width / 2} ${y - edgeTextBbox.height / 2})`}
      className={['wasm-flow__edge-textwrapper', className].filter(Boolean).join(' ')}
      visibility={edgeTextBbox.width ? 'visible' : 'hidden'}
      {...rest}
    >
      {labelShowBg && (
        <rect
          width={edgeTextBbox.width + 2 * labelBgPadding[0]}
          x={-labelBgPadding[0]}
          y={-labelBgPadding[1]}
          height={edgeTextBbox.height + 2 * labelBgPadding[1]}
          rx={labelBgBorderRadius}
          ry={labelBgBorderRadius}
          className="wasm-flow__edge-textbg"
          style={labelBgStyle}
        />
      )}
      <text
        ref={edgeTextRef}
        className="wasm-flow__edge-text"
        y={edgeTextBbox.height / 2}
        dy="0.3em"
        style={labelStyle}
      >
        {label}
      </text>
      {children}
    </g>
  );
}

EdgeTextComponent.displayName = 'EdgeText';
export const EdgeText = memo(EdgeTextComponent);

export function BaseEdge({
  id,
  path,
  labelX,
  labelY,
  label,
  labelStyle,
  labelShowBg,
  labelBgStyle,
  labelBgPadding,
  labelBgBorderRadius,
  style,
  markerEnd,
  markerStart,
  interactionWidth = 20,
}: BaseEdgeProps) {
  return (
    <>
      <path
        id={id}
        style={style}
        d={path}
        fill="none"
        className="wasm-flow__edge-path"
        markerEnd={markerEnd}
        markerStart={markerStart}
      />
      {interactionWidth > 0 && (
        <path
          d={path}
          fill="none"
          strokeOpacity={0}
          strokeWidth={interactionWidth}
          className="wasm-flow__edge-interaction"
        />
      )}
      {label && labelX !== undefined && labelY !== undefined && (
        <EdgeText
          x={labelX}
          y={labelY}
          label={label}
          labelStyle={labelStyle}
          labelShowBg={labelShowBg}
          labelBgStyle={labelBgStyle}
          labelBgPadding={labelBgPadding}
          labelBgBorderRadius={labelBgBorderRadius}
        />
      )}
    </>
  );
}

export function EdgeAnchor({
  position,
  centerX,
  centerY,
  radius = 10,
  type,
  onPointerDown,
  onMouseEnter,
  onMouseLeave,
}: {
  position: Position;
  centerX: number;
  centerY: number;
  radius?: number;
  type: 'source' | 'target';
  onPointerDown: (event: React.PointerEvent<SVGCircleElement>) => void;
  onMouseEnter: () => void;
  onMouseLeave: () => void;
}) {
  const shiftX = position === 'left' ? -radius : position === 'right' ? radius : 0;
  const shiftY = position === 'top' ? -radius : position === 'bottom' ? radius : 0;
  return (
    <circle
      className={`wasm-flow__edgeupdater wasm-flow__edgeupdater-${type} nopan nodrag`}
      cx={centerX + shiftX}
      cy={centerY + shiftY}
      r={radius}
      fill="transparent"
      stroke="transparent"
      onPointerDown={onPointerDown}
      onMouseEnter={onMouseEnter}
      onMouseLeave={onMouseLeave}
    />
  );
}

export const BezierEdge = memo(function BezierEdge(props: EdgeProps) {
  const curvature =
    typeof props.pathOptions?.curvature === 'number' ? props.pathOptions.curvature : undefined;
  const [path, labelX, labelY] = getBezierPath({
    sourceX: props.sourceX,
    sourceY: props.sourceY,
    sourcePosition: props.sourcePosition,
    targetX: props.targetX,
    targetY: props.targetY,
    targetPosition: props.targetPosition,
    curvature,
  });
  return <BaseEdge {...props} path={path} labelX={labelX} labelY={labelY} />;
});

export const SimpleBezierEdge = memo(function SimpleBezierEdge(props: EdgeProps) {
  const [path, labelX, labelY] = getSimpleBezierPath({
    sourceX: props.sourceX,
    sourceY: props.sourceY,
    sourcePosition: props.sourcePosition,
    targetX: props.targetX,
    targetY: props.targetY,
    targetPosition: props.targetPosition,
  });
  return <BaseEdge {...props} path={path} labelX={labelX} labelY={labelY} />;
});

export const StraightEdge = memo(function StraightEdge(props: EdgeProps) {
  const [path, labelX, labelY] = getStraightPath({
    sourceX: props.sourceX,
    sourceY: props.sourceY,
    targetX: props.targetX,
    targetY: props.targetY,
  });
  return <BaseEdge {...props} path={path} labelX={labelX} labelY={labelY} />;
});

export const SmoothStepEdge = memo(function SmoothStepEdge(props: EdgeProps) {
  const po = props.pathOptions;
  const [path, labelX, labelY] = getSmoothStepPath({
    sourceX: props.sourceX,
    sourceY: props.sourceY,
    sourcePosition: props.sourcePosition,
    targetX: props.targetX,
    targetY: props.targetY,
    targetPosition: props.targetPosition,
    borderRadius: typeof po?.borderRadius === 'number' ? po.borderRadius : undefined,
    offset: typeof po?.offset === 'number' ? po.offset : undefined,
    stepPosition: typeof po?.stepPosition === 'number' ? po.stepPosition : undefined,
  });
  return <BaseEdge {...props} path={path} labelX={labelX} labelY={labelY} />;
});

export const StepEdge = memo(function StepEdge(props: EdgeProps) {
  const po = props.pathOptions;
  const [path, labelX, labelY] = getStepPath({
    sourceX: props.sourceX,
    sourceY: props.sourceY,
    sourcePosition: props.sourcePosition,
    targetX: props.targetX,
    targetY: props.targetY,
    targetPosition: props.targetPosition,
    offset: typeof po?.offset === 'number' ? po.offset : undefined,
  });
  return <BaseEdge {...props} path={path} labelX={labelX} labelY={labelY} />;
});

export { getSimpleBezierPath };

export const builtinEdgeTypes = {
  default: BezierEdge,
  bezier: BezierEdge,
  simplebezier: SimpleBezierEdge,
  straight: StraightEdge,
  smoothstep: SmoothStepEdge,
  step: StepEdge,
};
