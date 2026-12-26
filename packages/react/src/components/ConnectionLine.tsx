import type { CSSProperties } from 'react';
import {
  ConnectionLineType,
  getBezierPath,
  getConnectionStatus,
  getSimpleBezierPath,
  getSmoothStepPath,
  getStepPath,
  getStraightPath,
  pointToRendererPoint,
} from '@wasmflow-rs/system';
import { useConnection, useOptionsStore, useViewportStore } from '../hooks';

export function ConnectionLine({
  style,
  containerStyle,
}: {
  style?: CSSProperties;
  containerStyle?: CSSProperties;
}) {
  const connection = useConnection();
  const transform = useViewportStore((s) => s.transform);
  const lineType = useOptionsStore((s) => s.connectionLineType);
  const CustomLine = useOptionsStore((s) => s.connectionLineComponent);
  const nodesConnectable = useOptionsStore((s) => s.nodesConnectable);

  if (!nodesConnectable || !connection.inProgress) {
    return null;
  }

  const fromX = connection.from.x;
  const fromY = connection.from.y;
  const toFlow = pointToRendererPoint(connection.to, transform);
  const status = getConnectionStatus(connection.isValid);

  let path = '';
  if (lineType === ConnectionLineType.Straight) {
    [path] = getStraightPath({
      sourceX: fromX,
      sourceY: fromY,
      targetX: toFlow.x,
      targetY: toFlow.y,
    });
  } else if (lineType === ConnectionLineType.Step) {
    [path] = getStepPath({
      sourceX: fromX,
      sourceY: fromY,
      sourcePosition: connection.fromPosition,
      targetX: toFlow.x,
      targetY: toFlow.y,
      targetPosition: connection.toPosition,
    });
  } else if (lineType === ConnectionLineType.SmoothStep) {
    [path] = getSmoothStepPath({
      sourceX: fromX,
      sourceY: fromY,
      sourcePosition: connection.fromPosition,
      targetX: toFlow.x,
      targetY: toFlow.y,
      targetPosition: connection.toPosition,
    });
  } else if (lineType === ConnectionLineType.SimpleBezier) {
    [path] = getSimpleBezierPath({
      sourceX: fromX,
      sourceY: fromY,
      sourcePosition: connection.fromPosition,
      targetX: toFlow.x,
      targetY: toFlow.y,
      targetPosition: connection.toPosition,
    });
  } else {
    [path] = getBezierPath({
      sourceX: fromX,
      sourceY: fromY,
      sourcePosition: connection.fromPosition,
      targetX: toFlow.x,
      targetY: toFlow.y,
      targetPosition: connection.toPosition,
    });
  }

  return (
    <svg
      className="wasm-flow__connectionline"
      style={{ overflow: 'visible', width: '100%', height: '100%', ...containerStyle }}
    >
      <g className={`wasm-flow__connection ${status ?? ''}`}>
        {CustomLine ? (
          <CustomLine
            connectionLineStyle={style}
            connectionLineType={lineType}
            fromNode={connection.fromNode}
            fromHandle={connection.fromHandle}
            fromX={fromX}
            fromY={fromY}
            toX={toFlow.x}
            toY={toFlow.y}
            fromPosition={connection.fromPosition}
            toPosition={connection.toPosition}
            connectionStatus={status}
            toNode={connection.toNode}
            toHandle={connection.toHandle}
            pointer={connection.pointer}
          />
        ) : (
          <path
            d={path}
            fill="none"
            className="wasm-flow__connection-path"
            style={{
              stroke:
                status === 'valid'
                  ? '#22c55e'
                  : status === 'invalid'
                    ? '#ef4444'
                    : undefined,
              ...style,
            }}
          />
        )}
      </g>
    </svg>
  );
}
