// @vitest-environment jsdom
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { act, fireEvent } from '@testing-library/react';
import { expect } from 'vitest';
import { initWasmSync, type Edge, type Node } from '../../index';

let wasmReady = false;

export function ensureWasmInit(): void {
  if (wasmReady) {
    return;
  }
  const wasmBytes = readFileSync(
    resolve(import.meta.dirname, '../../../../system/pkg/wasmflow_wasm_bg.wasm'),
  );
  initWasmSync(wasmBytes);
  wasmReady = true;
}

export const makeNode = (id: string, x = 0, y = 0, extra?: Partial<Node>): Node => ({
  id,
  type: 'default',
  position: { x, y },
  data: { label: `Node ${id}` },
  measured: { width: 100, height: 40 },
  ...extra,
});

export const makeEdge = (
  id: string,
  source: string,
  target: string,
  extra?: Partial<Edge>,
): Edge => ({
  id,
  source,
  target,
  ...extra,
});

const NUMBER = String.raw`-?\d*\.?\d+(?:e[-+]?\d+)?`;
const MATCH_TRANSLATE = new RegExp(
  String.raw`translate\(\s*(${NUMBER})px(?:\s*,\s*(${NUMBER})px)?\s*\)`,
  'i',
);
const MATCH_TRANSLATE_PCT = new RegExp(
  String.raw`translate\(\s*(${NUMBER})%\s*,\s*(${NUMBER})%\s*\)`,
  'i',
);
const MATCH_SCALE = new RegExp(String.raw`scale\(\s*(${NUMBER})\s*\)`, 'i');

export function parseTransform(element: Element): {
  translateX: number;
  translateY: number;
  scale: number;
} {
  const transformString = (element as HTMLElement).style.transform || '';
  const translate = transformString.match(MATCH_TRANSLATE);
  const scale = transformString.match(MATCH_SCALE);

  if (!translate) {
    return { translateX: 0, translateY: 0, scale: scale ? parseFloat(scale[1]) : 1 };
  }

  return {
    translateX: parseFloat(translate[1]),
    translateY: translate[2] === undefined ? 0 : parseFloat(translate[2]),
    scale: scale ? parseFloat(scale[1]) : 1,
  };
}

export function expectToBeWithin(actual: number, expected: number, tolerance = 1): void {
  expect(
    Math.abs(actual - expected),
    `expected ${actual} to be within ${tolerance} of ${expected}`,
  ).toBeLessThanOrEqual(tolerance);
}

export function makeDOMRect(x: number, y: number, width: number, height: number): DOMRect {
  return {
    x,
    y,
    left: x,
    top: y,
    right: x + width,
    bottom: y + height,
    width,
    height,
    toJSON() {
      return { x, y, left: x, top: y, right: x + width, bottom: y + height, width, height };
    },
  } as DOMRect;
}

function getViewportTransformFor(el: Element): { tx: number; ty: number; scale: number } {
  const vp = el.closest('.wasm-flow')?.querySelector('.wasm-flow__viewport');
  if (!vp) {
    return { tx: 0, ty: 0, scale: 1 };
  }
  const t = parseTransform(vp);
  return { tx: t.translateX, ty: t.translateY, scale: t.scale };
}

function parsePx(val: string | undefined | null): number | null {
  if (!val) {
    return null;
  }
  const n = parseFloat(val);
  return Number.isFinite(n) && val.endsWith('px') ? n : null;
}

export interface BrowserMockOptions {
  paneWidth?: number;
  paneHeight?: number;
  nodeWidth?: number;
  nodeHeight?: number;
  toolbarWidth?: number;
  toolbarHeight?: number;
  handleSize?: number;
}

export interface BrowserMockHandle {
  restore: () => void;
  setPaneSize: (w: number, h: number) => void;
  getResizeObservers: () => MockResizeObserver[];
}

export class MockResizeObserver {
  callback: ResizeObserverCallback;
  elements = new Set<Element>();
  constructor(callback: ResizeObserverCallback) {
    this.callback = callback;
  }
  observe(el: Element) {
    this.elements.add(el);
  }
  unobserve(el: Element) {
    this.elements.delete(el);
  }
  disconnect() {
    this.elements.clear();
  }
  trigger() {
    const entries = Array.from(this.elements).map(
      (target) =>
        ({
          target,
          contentRect: target.getBoundingClientRect(),
        }) as ResizeObserverEntry,
    );
    if (entries.length) {
      this.callback(entries, this);
    }
  }
}

export function installBrowserMocks(options: BrowserMockOptions = {}): BrowserMockHandle {
  let paneWidth = options.paneWidth ?? 800;
  let paneHeight = options.paneHeight ?? 600;
  const defaultNodeWidth = options.nodeWidth ?? 100;
  const defaultNodeHeight = options.nodeHeight ?? 40;
  const toolbarWidth = options.toolbarWidth ?? 80;
  const toolbarHeight = options.toolbarHeight ?? 24;
  const handleSize = options.handleSize ?? 10;

  const observers: MockResizeObserver[] = [];
  const origRO = (globalThis as { ResizeObserver?: unknown }).ResizeObserver;
  const origPE = (globalThis as { PointerEvent?: unknown }).PointerEvent;
  const origGBCR = Element.prototype.getBoundingClientRect;
  const origOffsetW = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'offsetWidth');
  const origOffsetH = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'offsetHeight');
  const origSetPC = (Element.prototype as unknown as Record<string, unknown>).setPointerCapture;
  const origRelPC = (Element.prototype as unknown as Record<string, unknown>).releasePointerCapture;
  const origEFP = (Document.prototype as unknown as Record<string, unknown>).elementFromPoint;

  // PointerEvent polyfill for jsdom
  if (typeof globalThis.PointerEvent === 'undefined') {
    class PolyfillPointerEvent extends MouseEvent {
      pointerId: number;
      pointerType: string;
      isPrimary: boolean;
      width: number;
      height: number;
      pressure: number;
      constructor(type: string, init: PointerEventInit = {}) {
        super(type, { bubbles: true, cancelable: true, composed: true, ...init });
        this.pointerId = init.pointerId ?? 1;
        this.pointerType = init.pointerType ?? 'mouse';
        this.isPrimary = init.isPrimary ?? true;
        this.width = init.width ?? 1;
        this.height = init.height ?? 1;
        this.pressure = init.pressure ?? (init.buttons ? 0.5 : 0);
      }
    }
    (globalThis as unknown as { PointerEvent: typeof PointerEvent }).PointerEvent =
      PolyfillPointerEvent as unknown as typeof PointerEvent;
  }

  (globalThis as unknown as { ResizeObserver: unknown }).ResizeObserver = class extends (
    MockResizeObserver
  ) {
    constructor(cb: ResizeObserverCallback) {
      super(cb);
      observers.push(this);
    }
  };

  Object.defineProperty(Element.prototype, 'setPointerCapture', {
    configurable: true,
    writable: true,
    value: () => {},
  });
  Object.defineProperty(Element.prototype, 'releasePointerCapture', {
    configurable: true,
    writable: true,
    value: () => {},
  });

  function nodeLocalSize(el: HTMLElement): { w: number; h: number } {
    const sw = parsePx(el.style.width);
    const sh = parsePx(el.style.height);
    const attrW = el.getAttribute('data-mock-width');
    const attrH = el.getAttribute('data-mock-height');
    return {
      w: sw ?? (attrW ? parseFloat(attrW) : defaultNodeWidth),
      h: sh ?? (attrH ? parseFloat(attrH) : defaultNodeHeight),
    };
  }

  Object.defineProperty(HTMLElement.prototype, 'offsetWidth', {
    configurable: true,
    get() {
      const el = this as HTMLElement;
      if (
        el.classList.contains('wasm-flow') ||
        el.classList.contains('wasm-flow__pane') ||
        el.classList.contains('wasm-flow__renderer')
      ) {
        return parsePx(el.style.width) ?? paneWidth;
      }
      if (el.classList.contains('wasm-flow__node')) {
        return nodeLocalSize(el).w;
      }
      if (el.classList.contains('wasm-flow__handle')) {
        return handleSize;
      }
      if (el.classList.contains('wasm-flow__node-toolbar')) {
        return parsePx(el.style.width) ?? toolbarWidth;
      }
      if (el.classList.contains('wasm-flow__attribution')) {
        return 120;
      }
      return parsePx(el.style.width) ?? 0;
    },
  });

  Object.defineProperty(HTMLElement.prototype, 'offsetHeight', {
    configurable: true,
    get() {
      const el = this as HTMLElement;
      if (
        el.classList.contains('wasm-flow') ||
        el.classList.contains('wasm-flow__pane') ||
        el.classList.contains('wasm-flow__renderer')
      ) {
        return parsePx(el.style.height) ?? paneHeight;
      }
      if (el.classList.contains('wasm-flow__node')) {
        return nodeLocalSize(el).h;
      }
      if (el.classList.contains('wasm-flow__handle')) {
        return handleSize;
      }
      if (el.classList.contains('wasm-flow__node-toolbar')) {
        return parsePx(el.style.height) ?? toolbarHeight;
      }
      if (el.classList.contains('wasm-flow__attribution')) {
        return 20;
      }
      return parsePx(el.style.height) ?? 0;
    },
  });

  Element.prototype.getBoundingClientRect = function (this: Element): DOMRect {
    const el = this as HTMLElement;
    const cls = el.classList;

    if (
      cls?.contains('wasm-flow') ||
      cls?.contains('wasm-flow__pane') ||
      cls?.contains('wasm-flow__renderer')
    ) {
      const w = parsePx(el.style.width) ?? paneWidth;
      const h = parsePx(el.style.height) ?? paneHeight;
      return makeDOMRect(0, 0, w, h);
    }

    if (cls?.contains('wasm-flow__node')) {
      const { tx, ty, scale } = getViewportTransformFor(el);
      const t = parseTransform(el);
      const { w, h } = nodeLocalSize(el);
      return makeDOMRect(tx + t.translateX * scale, ty + t.translateY * scale, w * scale, h * scale);
    }

    if (cls?.contains('wasm-flow__handle')) {
      const parentNode = el.closest('.wasm-flow__node');
      if (parentNode) {
        const nr = parentNode.getBoundingClientRect();
        const pos = el.getAttribute('data-handlepos') ?? 'top';
        const hs = handleSize;
        if (pos === 'top') return makeDOMRect(nr.x + nr.width / 2 - hs / 2, nr.y - hs / 2, hs, hs);
        if (pos === 'bottom')
          return makeDOMRect(nr.x + nr.width / 2 - hs / 2, nr.y + nr.height - hs / 2, hs, hs);
        if (pos === 'left') return makeDOMRect(nr.x - hs / 2, nr.y + nr.height / 2 - hs / 2, hs, hs);
        if (pos === 'right')
          return makeDOMRect(nr.x + nr.width - hs / 2, nr.y + nr.height / 2 - hs / 2, hs, hs);
      }
      return makeDOMRect(0, 0, handleSize, handleSize);
    }

    if (cls?.contains('wasm-flow__resize-control')) {
      const parentNode = el.closest('.wasm-flow__node');
      if (parentNode) {
        const nr = parentNode.getBoundingClientRect();
        const x = cls.contains('left')
          ? nr.x
          : cls.contains('right')
            ? nr.x + nr.width
            : nr.x + nr.width / 2;
        const y = cls.contains('top')
          ? nr.y
          : cls.contains('bottom')
            ? nr.y + nr.height
            : nr.y + nr.height / 2;
        return makeDOMRect(x - 4, y - 4, 8, 8);
      }
    }

    if (cls?.contains('wasm-flow__node-toolbar')) {
      const transformStr = el.style.transform || '';
      const pxMatch = transformStr.match(MATCH_TRANSLATE);
      const allPct = [...transformStr.matchAll(new RegExp(MATCH_TRANSLATE_PCT.source, 'gi'))];
      const baseX = pxMatch ? parseFloat(pxMatch[1]) : 0;
      const baseY = pxMatch && pxMatch[2] !== undefined ? parseFloat(pxMatch[2]) : 0;
      const w = parsePx(el.style.width) ?? toolbarWidth;
      const h = parsePx(el.style.height) ?? toolbarHeight;
      let ox = 0;
      let oy = 0;
      for (const m of allPct) {
        ox += (parseFloat(m[1]) / 100) * w;
        oy += (parseFloat(m[2]) / 100) * h;
      }
      return makeDOMRect(baseX + ox, baseY + oy, w, h);
    }

    if (cls?.contains('wasm-flow__nodesselection-rect')) {
      const { tx, ty, scale } = getViewportTransformFor(el);
      const t = parseTransform(el);
      const w = parsePx(el.style.width) ?? 0;
      const h = parsePx(el.style.height) ?? 0;
      return makeDOMRect(tx + t.translateX * scale, ty + t.translateY * scale, w * scale, h * scale);
    }

    if (cls?.contains('wasm-flow__edge')) {
      const path = el.querySelector('.wasm-flow__edge-path');
      const d = path?.getAttribute('d') ?? '';
      const nums = d.match(/-?\d*\.?\d+/g)?.map(Number) ?? [];
      if (nums.length >= 4) {
        const xs: number[] = [];
        const ys: number[] = [];
        for (let i = 0; i + 1 < nums.length; i += 2) {
          xs.push(nums[i]);
          ys.push(nums[i + 1]);
        }
        const { tx, ty, scale } = getViewportTransformFor(el);
        const minX = Math.min(...xs);
        const maxX = Math.max(...xs);
        const minY = Math.min(...ys);
        const maxY = Math.max(...ys);
        return makeDOMRect(
          tx + minX * scale,
          ty + minY * scale,
          Math.max((maxX - minX) * scale, 10),
          Math.max((maxY - minY) * scale, 10),
        );
      }
    }

    if (cls?.contains('wasm-flow__attribution')) {
      const w = 120;
      const h = 20;
      const x = cls.contains('right') ? paneWidth - w : 0;
      const y = cls.contains('bottom') ? paneHeight - h : 0;
      return makeDOMRect(x, y, w, h);
    }

    if (cls?.contains('wasm-flow__minimap-svg')) {
      const w = Number(el.getAttribute('width') ?? 200);
      const h = Number(el.getAttribute('height') ?? 150);
      return makeDOMRect(paneWidth - w, paneHeight - h, w, h);
    }

    // Custom drag handle inside a node inherits parent corner
    if (cls?.contains('custom-drag-handle')) {
      const parentNode = el.closest('.wasm-flow__node');
      if (parentNode) {
        const nr = parentNode.getBoundingClientRect();
        return makeDOMRect(nr.x + 20, nr.y + 10, 20, 20);
      }
    }

    return origGBCR.call(this);
  };

  // elementFromPoint walks handles and nodes in document (or shadow roots via helper)
  const elementFromPointImpl = function (this: Document | ShadowRoot, x: number, y: number): Element | null {
    const root: Document | ShadowRoot = this;
    const handles = Array.from(root.querySelectorAll('.wasm-flow__handle')).reverse();
    for (const h of handles) {
      const r = h.getBoundingClientRect();
      if (x >= r.left - 4 && x <= r.right + 4 && y >= r.top - 4 && y <= r.bottom + 4) {
        return h;
      }
    }
    const nodes = Array.from(root.querySelectorAll('.wasm-flow__node')).reverse();
    for (const n of nodes) {
      const r = n.getBoundingClientRect();
      if (x >= r.left && x <= r.right && y >= r.top && y <= r.bottom) {
        return n;
      }
    }
    return root.querySelector('.wasm-flow__pane');
  };

  Object.defineProperty(Document.prototype, 'elementFromPoint', {
    configurable: true,
    writable: true,
    value: elementFromPointImpl,
  });
  if (typeof ShadowRoot !== 'undefined') {
    Object.defineProperty(ShadowRoot.prototype, 'elementFromPoint', {
      configurable: true,
      writable: true,
      value: elementFromPointImpl,
    });
  }

  return {
    restore() {
      (globalThis as { ResizeObserver?: unknown }).ResizeObserver = origRO;
      (globalThis as { PointerEvent?: unknown }).PointerEvent = origPE;
      Element.prototype.getBoundingClientRect = origGBCR;
      if (origOffsetW) Object.defineProperty(HTMLElement.prototype, 'offsetWidth', origOffsetW);
      if (origOffsetH) Object.defineProperty(HTMLElement.prototype, 'offsetHeight', origOffsetH);
      if (origSetPC) {
        Object.defineProperty(Element.prototype, 'setPointerCapture', {
          configurable: true,
          writable: true,
          value: origSetPC,
        });
      }
      if (origRelPC) {
        Object.defineProperty(Element.prototype, 'releasePointerCapture', {
          configurable: true,
          writable: true,
          value: origRelPC,
        });
      }
      if (origEFP) {
        Object.defineProperty(Document.prototype, 'elementFromPoint', {
          configurable: true,
          writable: true,
          value: origEFP,
        });
      } else {
        delete (Document.prototype as unknown as Record<string, unknown>).elementFromPoint;
      }
    },
    setPaneSize(w: number, h: number) {
      paneWidth = w;
      paneHeight = h;
      for (const ro of observers) {
        ro.trigger();
      }
    },
    getResizeObservers() {
      return observers;
    },
  };
}

export type Modifiers = Partial<Record<'shiftKey' | 'ctrlKey' | 'altKey' | 'metaKey', boolean>>;

export function getCenter(el: Element): { x: number; y: number } {
  const r = el.getBoundingClientRect();
  return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
}

export function dispatchPointer(
  target: EventTarget,
  type: string,
  init: {
    clientX?: number;
    clientY?: number;
    button?: number;
    buttons?: number;
    pointerId?: number;
    pointerType?: string;
    modifiers?: Modifiers;
  } = {},
): boolean {
  const ev = new PointerEvent(type, {
    bubbles: true,
    cancelable: true,
    composed: true,
    clientX: init.clientX ?? 0,
    clientY: init.clientY ?? 0,
    button: init.button ?? 0,
    buttons: init.buttons ?? (type === 'pointerup' ? 0 : 1),
    pointerId: init.pointerId ?? 1,
    pointerType: init.pointerType ?? 'mouse',
    isPrimary: true,
    ...init.modifiers,
  });
  return target.dispatchEvent(ev);
}

export function pointerDrag(
  target: Element,
  start: { x: number; y: number },
  delta: { x: number; y: number },
  opts: {
    steps?: number;
    button?: number;
    pointerType?: string;
    modifiers?: Modifiers;
    release?: boolean;
    moveTarget?: EventTarget;
  } = {},
): void {
  const steps = opts.steps ?? 5;
  const button = opts.button ?? 0;
  const doc = opts.moveTarget ?? target.ownerDocument;
  const release = opts.release ?? true;

  act(() => {
    dispatchPointer(target, 'pointerdown', {
      clientX: start.x,
      clientY: start.y,
      button,
      buttons: button === 2 ? 2 : button === 1 ? 4 : 1,
      pointerType: opts.pointerType,
      modifiers: opts.modifiers,
    });
    for (let i = 1; i <= steps; i++) {
      const p = i / steps;
      dispatchPointer(doc, 'pointermove', {
        clientX: start.x + delta.x * p,
        clientY: start.y + delta.y * p,
        button,
        buttons: button === 2 ? 2 : button === 1 ? 4 : 1,
        pointerType: opts.pointerType,
        modifiers: opts.modifiers,
      });
    }
    if (release) {
      dispatchPointer(doc, 'pointerup', {
        clientX: start.x + delta.x,
        clientY: start.y + delta.y,
        button,
        buttons: 0,
        pointerType: opts.pointerType,
        modifiers: opts.modifiers,
      });
    }
  });
}

export function pointerClick(
  target: Element,
  opts: { x?: number; y?: number; button?: number; modifiers?: Modifiers } = {},
): void {
  const center = getCenter(target);
  const clientX = opts.x ?? center.x;
  const clientY = opts.y ?? center.y;
  const button = opts.button ?? 0;
  act(() => {
    dispatchPointer(target, 'pointerdown', {
      clientX,
      clientY,
      button,
      buttons: 1,
      modifiers: opts.modifiers,
    });
    dispatchPointer(target, 'pointerup', {
      clientX,
      clientY,
      button,
      buttons: 0,
      modifiers: opts.modifiers,
    });
    fireEvent.click(target, { clientX, clientY, button, ...opts.modifiers });
  });
}

export function dispatchWheel(
  target: Element,
  init: {
    deltaX?: number;
    deltaY?: number;
    clientX?: number;
    clientY?: number;
    modifiers?: Modifiers;
  },
): WheelEvent {
  const ev = new WheelEvent('wheel', {
    bubbles: true,
    cancelable: true,
    composed: true,
    deltaX: init.deltaX ?? 0,
    deltaY: init.deltaY ?? 0,
    clientX: init.clientX ?? 400,
    clientY: init.clientY ?? 300,
    ...init.modifiers,
  });
  act(() => {
    target.dispatchEvent(ev);
  });
  return ev;
}

export function createTouchEvent(
  type: 'touchstart' | 'touchmove' | 'touchend' | 'touchcancel',
  target: EventTarget,
  points: Array<{ x: number; y: number; id?: number }>,
): Event {
  const touches = points.map((p, idx) => ({
    identifier: p.id ?? idx,
    clientX: p.x,
    clientY: p.y,
    pageX: p.x,
    pageY: p.y,
    target,
  }));
  const ev = new Event(type, { bubbles: true, cancelable: true, composed: true });
  Object.defineProperty(ev, 'touches', { value: type === 'touchend' ? [] : touches });
  Object.defineProperty(ev, 'changedTouches', { value: touches });
  Object.defineProperty(ev, 'targetTouches', { value: type === 'touchend' ? [] : touches });
  return ev;
}

export function dispatchKeyDown(
  target: EventTarget,
  key: string,
  code?: string,
  modifiers: Modifiers = {},
): void {
  act(() => {
    target.dispatchEvent(
      new KeyboardEvent('keydown', {
        key,
        code: code ?? key,
        bubbles: true,
        cancelable: true,
        composed: true,
        ...modifiers,
      }),
    );
  });
}

export function dispatchKeyUp(
  target: EventTarget,
  key: string,
  code?: string,
  modifiers: Modifiers = {},
): void {
  act(() => {
    target.dispatchEvent(
      new KeyboardEvent('keyup', {
        key,
        code: code ?? key,
        bubbles: true,
        cancelable: true,
        composed: true,
        ...modifiers,
      }),
    );
  });
}

export function pressKey(
  target: EventTarget,
  key: string,
  code?: string,
  modifiers: Modifiers = {},
): void {
  dispatchKeyDown(target, key, code, modifiers);
  dispatchKeyUp(target, key, code, modifiers);
}

export async function waitMs(ms = 30): Promise<void> {
  await act(async () => {
    await new Promise((r) => setTimeout(r, ms));
  });
}

export async function flushFrames(count = 4, delayMs = 20): Promise<void> {
  await act(async () => {
    for (let i = 0; i < count; i++) {
      await new Promise((r) => {
        if (typeof requestAnimationFrame === 'function') {
          requestAnimationFrame(() => r(undefined));
        } else {
          setTimeout(r, 16);
        }
      });
    }
    if (delayMs > 0) {
      await new Promise((r) => setTimeout(r, delayMs));
    }
  });
}
