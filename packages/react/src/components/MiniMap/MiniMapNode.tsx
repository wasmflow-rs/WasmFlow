import { memo, type CSSProperties, type MouseEvent as ReactMouseEvent } from 'react';

export type MiniMapNodeProps = {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
  borderRadius: number;
  className?: string;
  color?: string;
  shapeRendering: string;
  strokeColor?: string;
  strokeWidth?: number;
  style?: CSSProperties;
  selected: boolean;
  onClick?: (event: ReactMouseEvent, id: string) => void;
};

function MiniMapNodeComponent({
  id,
  x,
  y,
  width,
  height,
  style,
  color,
  strokeColor,
  strokeWidth,
  className,
  borderRadius,
  shapeRendering,
  selected,
  onClick,
}: MiniMapNodeProps) {
  const { background, backgroundColor } = style || {};
  const fill = (color || background || backgroundColor) as string | undefined;

  return (
    <rect
      className={['wasm-flow__minimap-node', selected ? 'selected' : '', className]
        .filter(Boolean)
        .join(' ')}
      x={x}
      y={y}
      rx={borderRadius}
      ry={borderRadius}
      width={width}
      height={height}
      style={{
        fill,
        stroke: strokeColor,
        strokeWidth,
      }}
      shapeRendering={shapeRendering}
      onClick={onClick ? (event) => onClick(event, id) : undefined}
    />
  );
}

export const MiniMapNode = memo(MiniMapNodeComponent);
