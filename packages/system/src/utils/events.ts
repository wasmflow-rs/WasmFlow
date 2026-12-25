import type { SnapGrid, Transform, XYPosition } from '../types';
import { getWasm } from '../wasm';

export type PointerLikeEvent = MouseEvent | TouchEvent | PointerEvent;

export function isTouchEvent(event: Event): event is TouchEvent {
  return typeof TouchEvent !== 'undefined' && event instanceof TouchEvent;
}

export function isMouseEvent(event: Event): event is MouseEvent {
  return typeof MouseEvent !== 'undefined' && event instanceof MouseEvent;
}

export function isWheelEvent(event: Event): event is WheelEvent {
  return typeof WheelEvent !== 'undefined' && event instanceof WheelEvent;
}

export function isPointerEvent(event: Event): event is MouseEvent | TouchEvent {
  return isMouseEvent(event) || isTouchEvent(event);
}

export function getTouchPoint(event: MouseEvent | TouchEvent): [number, number] {
  if (isTouchEvent(event)) {
    const touch = event.touches[0] ?? event.changedTouches[0];
    return [touch?.clientX ?? 0, touch?.clientY ?? 0];
  }
  return [event.clientX, event.clientY];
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
  let current: Node | null = target instanceof Node ? target : null;
  while (current) {
    if (current instanceof Element && typeof current.matches === 'function' && current.matches(selector)) {
      return true;
    }
    if (current === boundary) {
      return false;
    }
    if (current.parentElement) {
      current = current.parentElement;
    } else if (current.parentNode) {
      current = current.parentNode;
    } else if (typeof ShadowRoot !== 'undefined' && current instanceof ShadowRoot) {
      current = current.host;
    } else {
      const root = current.getRootNode?.();
      current = typeof ShadowRoot !== 'undefined' && root instanceof ShadowRoot ? root.host : null;
    }
  }
  return false;
}

/** Shadow-DOM-safe selector test checking `event.composedPath()` before falling back to `hasSelector`. */
export function eventHasSelector(
  event: Event,
  selector: string,
  boundary: Element,
): boolean {
  const path = event.composedPath?.();
  if (path && path.length > 0) {
    for (const node of path) {
      if (node instanceof Element && typeof node.matches === 'function' && node.matches(selector)) {
        return true;
      }
      if (node === boundary) {
        return false;
      }
    }
    return false;
  }
  return hasSelector(event.target, selector, boundary);
}
