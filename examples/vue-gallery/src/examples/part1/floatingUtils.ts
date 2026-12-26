import { Position, type InternalNode, type XYPosition } from '@wasmflow-rs/vue';

function getNodeIntersection(intersectionNode: InternalNode, targetNode: InternalNode): XYPosition {
  const w = (intersectionNode.measured?.width ?? intersectionNode.width ?? 100) / 2;
  const h = (intersectionNode.measured?.height ?? intersectionNode.height ?? 44) / 2;
  const safeW = w > 0 ? w : 50;
  const safeH = h > 0 ? h : 22;

  const p1 = intersectionNode.internals.positionAbsolute;
  const tw = (targetNode.measured?.width ?? targetNode.width ?? 100) / 2;
  const th = (targetNode.measured?.height ?? targetNode.height ?? 44) / 2;
  const p2 = targetNode.internals.positionAbsolute;

  const x2 = p1.x + safeW;
  const y2 = p1.y + safeH;
  const x1 = p2.x + (tw > 0 ? tw : 50);
  const y1 = p2.y + (th > 0 ? th : 22);

  const xx1 = (x1 - x2) / (2 * safeW) - (y1 - y2) / (2 * safeH);
  const yy1 = (x1 - x2) / (2 * safeW) + (y1 - y2) / (2 * safeH);
  const denom = Math.abs(xx1) + Math.abs(yy1);
  if (denom === 0) {
    return { x: x2, y: y2 };
  }
  const a = 1 / denom;
  const xx3 = a * xx1;
  const yy3 = a * yy1;

  return {
    x: safeW * (xx3 + yy3) + x2,
    y: safeH * (-xx3 + yy3) + y2,
  };
}

function getEdgePosition(node: InternalNode, intersectionPoint: XYPosition): Position {
  const nx = Math.round(node.internals.positionAbsolute.x);
  const ny = Math.round(node.internals.positionAbsolute.y);
  const nw = node.measured?.width ?? node.width ?? 100;
  const nh = node.measured?.height ?? node.height ?? 44;
  const px = Math.round(intersectionPoint.x);
  const py = Math.round(intersectionPoint.y);

  if (px <= nx + 1) return Position.Left;
  if (px >= nx + nw - 1) return Position.Right;
  if (py <= ny + 1) return Position.Top;
  if (py >= ny + nh - 1) return Position.Bottom;
  return Position.Top;
}

export function getEdgeParams(source: InternalNode, target: InternalNode) {
  const sourceIntersectionPoint = getNodeIntersection(source, target);
  const targetIntersectionPoint = getNodeIntersection(target, source);

  return {
    sx: sourceIntersectionPoint.x,
    sy: sourceIntersectionPoint.y,
    tx: targetIntersectionPoint.x,
    ty: targetIntersectionPoint.y,
    sourcePos: getEdgePosition(source, sourceIntersectionPoint),
    targetPos: getEdgePosition(target, targetIntersectionPoint),
  };
}
