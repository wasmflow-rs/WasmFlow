import type { Dimensions, HandleBounds, HandleType, Position } from '../types';

/** Reads rendered layout dimensions of a node element (independent of CSS zoom transform). */
export function getDimensions(node: HTMLElement): Dimensions {
  return {
    width: node.offsetWidth,
    height: node.offsetHeight,
  };
}

/** Measures all handles of `type` inside `nodeElement`, returning flow-relative bounds. */
export function getHandleBounds(
  type: HandleType,
  nodeElement: HTMLElement,
  nodeBounds: DOMRect,
  zoom: number,
  nodeId: string,
): HandleBounds[] | null {
  const handles = nodeElement.querySelectorAll(`.${type}`);
  if (!handles.length) {
    return null;
  }

  const invZoom = zoom === 0 ? 1 : 1 / zoom;
  return Array.from(handles).map((handle) => {
    const handleBounds = handle.getBoundingClientRect();
    const pos = (handle.getAttribute('data-handlepos') as Position | null) ?? ('bottom' as Position);
    return {
      id: handle.getAttribute('data-handleid') || null,
      nodeId,
      position: pos,
      type,
      x: (handleBounds.left - nodeBounds.left) * invZoom,
      y: (handleBounds.top - nodeBounds.top) * invZoom,
      width: handleBounds.width * invZoom,
      height: handleBounds.height * invZoom,
    };
  });
}

/** Returns the enclosing Document or ShadowRoot for an event target. */
export function getHostForElement(element: EventTarget | null): Document | ShadowRoot {
  if (element instanceof Node) {
    const root = element.getRootNode();
    if (root instanceof Document || root instanceof ShadowRoot) {
      return root;
    }
  }
  return document;
}

const INPUT_TAGS = new Set(['INPUT', 'SELECT', 'TEXTAREA']);

/** Returns `true` when focus/target is an editable form element. */
export function isInputDOMNode(event: KeyboardEvent): boolean {
  const target = (event.composedPath?.()[0] ?? event.target) as HTMLElement | null;
  if (!target) {
    return false;
  }
  return (
    INPUT_TAGS.has(target.nodeName) ||
    target.isContentEditable ||
    Boolean(target.closest('.nokey'))
  );
}

/** Detects macOS user agent for trackpad pinch zoom heuristics. */
export function isMacOs(): boolean {
  return typeof navigator !== 'undefined' && navigator.userAgent.includes('Mac');
}

/** Parses a numeric pixel value or `"120px"` CSS length. */
export function parsePixelValue(value: unknown, fallback: number): number {
  if (typeof value === 'number' && Number.isFinite(value)) {
    return value;
  }
  if (typeof value === 'string') {
    const match = /^\s*(\d*\.?\d+)(px)?\s*$/.exec(value);
    if (match) {
      return Number(match[1]);
    }
  }
  return fallback;
}
