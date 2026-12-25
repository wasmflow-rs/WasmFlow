import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { flushSync, mount, unmount, type Component } from 'svelte';
import { initWasmSync } from '../lib/index.js';

let wasmLoaded = false;

if (typeof globalThis.PointerEvent === 'undefined') {
  class PolyfillPointerEvent extends MouseEvent {
    pointerId: number;
    pointerType: string;
    isPrimary: boolean;
    constructor(type: string, init: PointerEventInit = {}) {
      super(type, init);
      this.pointerId = init.pointerId ?? 1;
      this.pointerType = init.pointerType ?? 'mouse';
      this.isPrimary = init.isPrimary ?? true;
    }
  }
  (globalThis as unknown as Record<string, unknown>).PointerEvent = PolyfillPointerEvent;
}

export function ensureWasmInit(): void {
  if (wasmLoaded) return;
  const wasmBytes = readFileSync(
    resolve(import.meta.dirname, '../../../system/pkg/wasmflow_wasm_bg.wasm'),
  );
  initWasmSync(wasmBytes);
  wasmLoaded = true;
}

const mountedApps: Array<Record<string, unknown>> = [];

export function trackMounted<T extends Record<string, unknown>>(app: T): T {
  mountedApps.push(app);
  return app;
}

export function mountFixture<Props extends Record<string, unknown>>(
  component: Component<Props>,
  props: Props,
  target?: HTMLElement | ShadowRoot,
): { app: Record<string, unknown>; target: HTMLElement | ShadowRoot } {
  let root = target;
  if (!root) {
    const div = document.createElement('div');
    document.body.appendChild(div);
    root = div;
  }
  const app = mount(component, { target: root, props });
  mountedApps.push(app);
  flushSync();
  return { app, target: root };
}

export function cleanupMounted(): void {
  while (mountedApps.length > 0) {
    const app = mountedApps.pop()!;
    unmount(app);
  }
  document.body.innerHTML = '';
}

export function makeRect(x: number, y: number, width: number, height: number): DOMRect {
  return {
    x,
    y,
    left: x,
    top: y,
    right: x + width,
    bottom: y + height,
    width,
    height,
    toJSON: () => ({ x, y, width, height }),
  } as DOMRect;
}

export function mockElementRect(el: Element, rect: { x: number; y: number; width: number; height: number }): void {
  const domRect = makeRect(rect.x, rect.y, rect.width, rect.height);
  Object.defineProperty(el, 'getBoundingClientRect', {
    configurable: true,
    value: () => domRect,
  });
  Object.defineProperty(el, 'offsetWidth', {
    configurable: true,
    get: () => rect.width,
  });
  Object.defineProperty(el, 'offsetHeight', {
    configurable: true,
    get: () => rect.height,
  });
}

export function mockFlowLayout(
  root: ParentNode,
  opts: {
    flowRect?: { x: number; y: number; width: number; height: number };
    nodes?: Record<string, { x: number; y: number; width: number; height: number }>;
    handles?: Array<{ selector: string; x: number; y: number; width: number; height: number }>;
  } = {},
): void {
  const flowRect = opts.flowRect ?? { x: 0, y: 0, width: 800, height: 600 };
  const wrapper = root.querySelector('[data-testid="wf__wrapper"]');
  const pane = root.querySelector('.wasm-flow__pane');
  if (wrapper) mockElementRect(wrapper, flowRect);
  if (pane) mockElementRect(pane, flowRect);

  if (opts.nodes) {
    for (const [id, r] of Object.entries(opts.nodes)) {
      const nodeEl = root.querySelector(`.wasm-flow__node[data-id="${id}"]`);
      if (nodeEl) mockElementRect(nodeEl, r);
    }
  }
  if (opts.handles) {
    for (const h of opts.handles) {
      const handleEl = root.querySelector(h.selector);
      if (handleEl) mockElementRect(handleEl, { x: h.x, y: h.y, width: h.width, height: h.height });
    }
  }
}

export function dispatchPointer(
  target: EventTarget,
  type: 'pointerdown' | 'pointermove' | 'pointerup' | 'pointercancel',
  init: {
    clientX?: number;
    clientY?: number;
    button?: number;
    buttons?: number;
    pointerId?: number;
    pointerType?: string;
    shiftKey?: boolean;
    ctrlKey?: boolean;
    metaKey?: boolean;
  } = {},
): Event {
  const baseInit: MouseEventInit & PointerEventInit = {
    bubbles: true,
    cancelable: true,
    composed: true,
    clientX: init.clientX ?? 0,
    clientY: init.clientY ?? 0,
    button: init.button ?? 0,
    buttons: init.buttons ?? (type === 'pointerup' ? 0 : 1),
    pointerId: init.pointerId ?? 1,
    pointerType: init.pointerType ?? 'mouse',
    shiftKey: init.shiftKey ?? false,
    ctrlKey: init.ctrlKey ?? false,
    metaKey: init.metaKey ?? false,
  };
  const event = new PointerEvent(type, baseInit);
  target.dispatchEvent(event);
  flushSync();
  return event;
}

export function dispatchWheel(
  target: EventTarget,
  init: {
    deltaY?: number;
    deltaX?: number;
    deltaMode?: number;
    ctrlKey?: boolean;
    clientX?: number;
    clientY?: number;
  } = {},
): WheelEvent {
  const ev = new WheelEvent('wheel', {
    bubbles: true,
    cancelable: true,
    composed: true,
    deltaY: init.deltaY ?? 0,
    deltaX: init.deltaX ?? 0,
    deltaMode: init.deltaMode ?? 0,
    ctrlKey: init.ctrlKey ?? false,
    clientX: init.clientX ?? 0,
    clientY: init.clientY ?? 0,
  });
  target.dispatchEvent(ev);
  flushSync();
  return ev;
}

export function dispatchKey(
  target: EventTarget,
  type: 'keydown' | 'keyup',
  init: KeyboardEventInit,
): KeyboardEvent {
  const ev = new KeyboardEvent(type, {
    bubbles: true,
    cancelable: true,
    composed: true,
    ...init,
  });
  target.dispatchEvent(ev);
  flushSync();
  return ev;
}

export function withElementFromPoint(
  doc: Document | ShadowRoot,
  impl: (x: number, y: number) => Element | null,
): () => void {
  const hadOwn = Object.prototype.hasOwnProperty.call(doc, 'elementFromPoint');
  const prev = (doc as Document).elementFromPoint;
  Object.defineProperty(doc, 'elementFromPoint', {
    configurable: true,
    writable: true,
    value: impl,
  });
  return () => {
    if (hadOwn) {
      Object.defineProperty(doc, 'elementFromPoint', {
        configurable: true,
        writable: true,
        value: prev,
      });
    } else {
      delete (doc as unknown as Record<string, unknown>).elementFromPoint;
    }
  };
}

export async function flushRaf(): Promise<void> {
  await new Promise<void>((resolveRaf) => {
    requestAnimationFrame(() => resolveRaf());
  });
  flushSync();
}
