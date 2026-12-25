import { memo, type CSSProperties, type ReactNode } from 'react';
import {
  getBezierPath,
  getSimpleBezierPath,
  getSmoothStepPath,
  getStepPath,
  getStraightPath,
  type Position,
} from '@wasmflow/system';
import type { EdgeProps } from '../types';

export function EdgeText({
  x,
  y,
  label,
  labelStyle,
  labelShowBg = true,
  labelBgStyle,
  labelBgPadding = [2, 4],
  labelBgBorderRadius = 2,
}: {
  x: number;
  y: number;
  label?: ReactNode;
  labelStyle?: CSSProperties;
  labelShowBg?: boolean;
  labelBgStyle?: CSSProperties;
  labelBgPadding?: [number, number];
  labelBgBorderRadius?: number;
}) {
  if (!label) {
    return null;
  }
  const text = typeof label === 'string' || typeof label === 'number' ? String(label) : null;
  const estWidth = text ? text.length * 6.2 + labelBgPadding[0] * 2 : 48;
  const estHeight = 14 + labelBgPadding[1] * 2;

  return (
    <g
      transform={`translate(${x}, ${y})`}
      className="wasm-flow__edge-textwrapper"
    >
      {labelShowBg && (
        <rect
          width={estWidth}
          height={estHeight}
          x={-estWidth / 2}
          y={-estHeight / 2}
          rx={labelBgBorderRadius}
          ry={labelBgBorderRadius}
          className="wasm-flow__edge-textbg"
          style={{
            fill: 'var(--xy-edge-label-background-color, var(--xy-edge-label-background-color-default, #fff))',
            ...labelBgStyle,
          }}
        />
      )}
      <text
        className="wasm-flow__edge-text"
        textAnchor="middle"
        dominantBaseline="central"
        style={labelStyle}
      >
        {label}
      </text>
    </g>
  );
}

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
}: {
  id?: string;
  path: string;
  labelX?: number;
  labelY?: number;
  label?: ReactNode;
  labelStyle?: CSSProperties;
  labelShowBg?: boolean;
  labelBgStyle?: CSSProperties;
  labelBgPadding?: [number, number];
  labelBgBorderRadius?: number;
  style?: CSSProperties;
  markerEnd?: string;
  markerStart?: string;
  interactionWidth?: number;
}) {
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
  const curvature = typeof props.pathOptions?.curvature === 'number' ? props.pathOptions.curvature : undefined;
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

export const builtinEdgeTypes = {
  default: BezierEdge,
  bezier: BezierEdge,
  simplebezier: SimpleBezierEdge,
  straight: StraightEdge,
  smoothstep: SmoothStepEdge,
  step: StepEdge,
};
