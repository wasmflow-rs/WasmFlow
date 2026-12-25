import type { SnapGrid, Transform, XYPosition } from '../types';
import { getWasm } from '../wasm';

export type PointerLikeEvent = MouseEvent | TouchEvent | PointerEvent;

export function isTouchEvent(event: Event): event is TouchEvent {
  return typeof TouchEvent !== 'undefined' && event instanceof TouchEvent;
}

export function getEventPosition(
  event: PointerLikeEvent,
  bounds?: DOMRect | null,
): XYPosition {
  let clientX = 0;
  let clientY = 0;

  if (isTouchEvent(event)) {
    const touch = event.touches[0] ?? event.changedTouches[0];
    if (touch) {
      clientX = touch.clientX;
      clientY = touch.clientY;
    }
  } else {
    clientX = event.clientX;
    clientY = event.clientY;
  }

  return {
    x: clientX - (bounds?.left ?? 0),
    y: clientY - (bounds?.top ?? 0),
  };
}

export function getPointerPosition(
  event: PointerLikeEvent,
  options: {
    transform: Transform;
    snapGrid: SnapGrid;
    snapToGrid: boolean;
    containerBounds: DOMRect | null;
  },
): { x: number; y: number; xSnapped: number; ySnapped: number } {
  const screen = getEventPosition(event, options.containerBounds);
  const wasm = getWasm();
  const raw = wasm.pointToRendererPoint(screen, options.transform, false, options.snapGrid) as XYPosition;
  const snapped = options.snapToGrid
    ? (wasm.snapPosition(raw, options.snapGrid) as XYPosition)
    : raw;
  return {
    x: raw.x,
    y: raw.y,
    xSnapped: snapped.x,
    ySnapped: snapped.y,
  };
}

export function hasSelector(
  target: EventTarget | null,
  selector: string,
  boundary: Element,
): boolean {
  let current = target as Element | null;
  while (current) {
    if (typeof current.matches === 'function' && current.matches(selector)) {
      return true;
    }
    if (current === boundary) {
      return false;
    }
    current = current.parentElement;
  }
  return false;
}
