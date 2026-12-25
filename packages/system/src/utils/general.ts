import type {
  AriaLabelConfig,
  Box,
  CoordinateExtent,
  Dimensions,
  InternalNodeBase,
  NodeBase,
  NodeLookup,
  NodeOrigin,
  OnError,
  Padding,
  Rect,
  Viewport,
  XYPosition,
} from '../types';
import { getWasm } from '../wasm';
import { defaultAriaLabelConfig } from './constants';
import { sanitizeInternalNodeForWasm, sanitizeNodeForWasm } from './wasm-sanitize';

export const clamp = (val: number, min = 0, max = 1): number => Math.min(Math.max(val, min), max);

export const isNumeric = (n: unknown): n is number => typeof n === 'number' && !Number.isNaN(n) && Number.isFinite(n);

export const isRectObject = (obj: unknown): obj is Rect => {
  if (typeof obj !== 'object' || obj === null) {
    return false;
  }
  const rect = obj as Record<string, unknown>;
  return isNumeric(rect.width) && isNumeric(rect.height) && isNumeric(rect.x) && isNumeric(rect.y);
};

export function isCoordinateExtent(extent?: CoordinateExtent | 'parent' | null): extent is CoordinateExtent {
  return extent !== undefined && extent !== null && extent !== 'parent';
}

export const clampPosition = (
  position: XYPosition = { x: 0, y: 0 },
  extent: CoordinateExtent,
  dimensions?: Partial<Dimensions>,
): XYPosition =>
  getWasm().clampPosition(position, extent, {
    width: dimensions?.width ?? 0,
    height: dimensions?.height ?? 0,
  }) as XYPosition;

export function clampPositionToParent<NodeType extends NodeBase>(
  childPosition: XYPosition,
  childDimensions: Dimensions,
  parent: InternalNodeBase<NodeType>,
): XYPosition {
  return getWasm().clampPositionToParent(
    childPosition,
    childDimensions,
    sanitizeInternalNodeForWasm(parent),
  ) as XYPosition;
}

export const getBoundsOfBoxes = (box1: Box, box2: Box): Box =>
  getWasm().getBoundsOfBoxes(box1, box2) as Box;

export const rectToBox = (rect: Rect): Box => getWasm().rectToBox(rect) as Box;

export const boxToRect = (box: Box): Rect => getWasm().boxToRect(box) as Rect;

export const getBoundsOfRects = (rect1: Rect, rect2: Rect): Rect =>
  getWasm().getBoundsOfRects(rect1, rect2) as Rect;

export const getRectsOverlappingArea = (
  aX: number,
  aY: number,
  aWidth: number,
  aHeight: number,
  bX: number,
  bY: number,
  bWidth: number,
  bHeight: number,
): number => getWasm().getRectsOverlappingArea(aX, aY, aWidth, aHeight, bX, bY, bWidth, bHeight);

export const getOverlappingArea = (rectA: Rect, rectB: Rect): number =>
  getWasm().getOverlappingArea(rectA, rectB);

export const isRectFullyOverlapped = (overlappingArea: number, rect: Rect): boolean =>
  getWasm().isRectFullyOverlapped(overlappingArea, rect);

export function getNodeDimensions(node: {
  measured?: { width?: number; height?: number };
  width?: number;
  height?: number;
  initialWidth?: number;
  initialHeight?: number;
}): Dimensions {
  return {
    width: node.measured?.width ?? node.width ?? node.initialWidth ?? 0,
    height: node.measured?.height ?? node.height ?? node.initialHeight ?? 0,
  };
}

export function nodeHasDimensions<NodeType extends NodeBase = NodeBase>(node: NodeType): boolean {
  return getWasm().nodeHasDimensions(sanitizeNodeForWasm(node));
}

export const nodeToRect = (node: InternalNodeBase | NodeBase, nodeOrigin: NodeOrigin = [0, 0]): Rect => {
  if ('internals' in node && node.internals?.positionAbsolute) {
    const dims = getNodeDimensions(node);
    return { x: node.internals.positionAbsolute.x, y: node.internals.positionAbsolute.y, ...dims };
  }
  return getWasm().nodeToRect(sanitizeNodeForWasm(node), nodeOrigin) as Rect;
};

export const nodeToBox = (node: InternalNodeBase | NodeBase, nodeOrigin: NodeOrigin = [0, 0]): Box => {
  if ('internals' in node && node.internals?.positionAbsolute) {
    const { x, y } = node.internals.positionAbsolute;
    const dims = getNodeDimensions(node);
    return { x, y, x2: x + dims.width, y2: y + dims.height };
  }
  return getWasm().nodeToBox(sanitizeNodeForWasm(node), nodeOrigin) as Box;
};

export function evaluateAbsolutePosition(
  position: XYPosition,
  dimensions: { width?: number; height?: number } = { width: 0, height: 0 },
  parentId: string,
  nodeLookup: NodeLookup,
  nodeOrigin: NodeOrigin,
): XYPosition {
  const nodesArray = Array.from(nodeLookup.values()).map(sanitizeInternalNodeForWasm);
  return getWasm().evaluateAbsolutePosition(
    position,
    { width: dimensions.width ?? 0, height: dimensions.height ?? 0 },
    parentId,
    nodesArray,
    nodeOrigin,
  ) as XYPosition;
}

export function getViewportForBounds(
  bounds: Rect,
  width: number,
  height: number,
  minZoom = 0,
  maxZoom = Infinity,
  padding: Padding = 0,
): Viewport {
  return getWasm().getViewportForBounds(bounds, width, height, minZoom, maxZoom, padding) as Viewport;
}

export function calcAutoPan(
  pos: XYPosition,
  bounds: Dimensions,
  speed = 15,
  distance = 40,
): [number, number] {
  return getWasm().calcAutoPan(pos, bounds, speed, distance) as [number, number];
}

export function areSetsEqual(a: Set<string>, b: Set<string>): boolean {
  if (a.size !== b.size) {
    return false;
  }
  for (const item of a) {
    if (!b.has(item)) {
      return false;
    }
  }
  return true;
}

export function withResolvers<T>(): {
  promise: Promise<T>;
  resolve: (value: T | PromiseLike<T>) => void;
  reject: (reason?: unknown) => void;
} {
  let resolve!: (value: T | PromiseLike<T>) => void;
  let reject!: (reason?: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

export function mergeAriaLabelConfig(partial?: Partial<AriaLabelConfig>): AriaLabelConfig {
  return { ...defaultAriaLabelConfig, ...(partial || {}) };
}

export const createDevWarn =
  (lib: string, helpUrl: string): OnError =>
  (id: string, message: string) => {
    if (typeof process !== 'undefined' && process.env?.NODE_ENV === 'development') {
      console.warn(`[${lib}]: ${message} Help: ${helpUrl}error#${id}`);
    }
  };

export const DEV_WARN: OnError = createDevWarn('WasmFlow', 'https://wasmflow.dev/');

export function isAttributionVisible(library: string): boolean {
  if (typeof document === 'undefined') {
    return true;
  }

  const pane = document.querySelector(`.${library}-flow__pane`);
  if (!pane || !pane.isConnected) {
    return true;
  }

  const paneStyle = getComputedStyle(pane);
  if (paneStyle.display === 'none') return true;
  if (paneStyle.visibility === 'hidden' || paneStyle.visibility === 'collapse') return true;
  if (paneStyle.opacity === '0') return true;
  if (paneStyle.width === '0' && paneStyle.height === '0') return true;
  const paneRect = pane.getBoundingClientRect();
  if (paneRect.width === 0 && paneRect.height === 0) return true;

  const attr = document.querySelector(`.${library}-flow__attribution`);
  if (!attr || !attr.isConnected) {
    return false;
  }

  const style = getComputedStyle(attr);
  if (style.display === 'none') return false;
  if (style.visibility === 'hidden' || style.visibility === 'collapse') return false;
  if (style.opacity === '0') return false;

  const rect = attr.getBoundingClientRect();
  if (rect.width === 0 && rect.height === 0) return false;

  return true;
}

let attributionWarningDisplayed = false;

export function handleAttributionWarning(library: 'react' | 'svelte' | 'vue' | 'wasm'): void {
  if (
    attributionWarningDisplayed ||
    typeof process === 'undefined' ||
    process.env?.NODE_ENV !== 'development'
  ) {
    return;
  }

  attributionWarningDisplayed = true;
  const framework = `${library.charAt(0).toUpperCase() + library.slice(1)} Flow`;

  setTimeout(() => {
    if (!isAttributionVisible(library)) {
      console.warn(
        `${framework}: It seems like you are hiding the attribution. Please only do this when you are subscribed to ${framework} Pro: https://${library}flow.dev/remove-attr\n%cYou can ignore this warning if you are subscribed.`,
        'font-style: italic;',
      );
    }
  }, 1000);
}
