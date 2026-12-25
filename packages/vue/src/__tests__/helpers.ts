import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { createApp, defineComponent, h, nextTick, type Component } from 'vue';
import { vi } from 'vitest';
import { initWasmSync, VueFlow, type VueFlowInstance, type VueFlowProps } from '../index';

export function ensureWasm(): void {
  const wasmBytes = readFileSync(resolve(import.meta.dirname, '../../../system/pkg/wasmflow_wasm_bg.wasm'));
  initWasmSync(wasmBytes);
}

export async function mountComponent(component: Component, props: Record<string, any> = {}, children?: any) {
  const container = document.createElement('div');
  document.body.appendChild(container);
  const app = createApp({
    render: () => h(component, props, children),
  });
  app.mount(container);
  await nextTick();
  return {
    container,
    app,
    unmount: () => {
      app.unmount();
      container.remove();
    },
  };
}

export function makeRect(x: number, y: number, width: number, height: number): DOMRect {
  return {
    x,
    y,
    left: x,
    top: y,
    width,
    height,
    right: x + width,
    bottom: y + height,
    toJSON: () => ({ x, y, left: x, top: y, width, height, right: x + width, bottom: y + height }),
  };
}

export function setElementRect(el: Element, x: number, y: number, width: number, height: number): void {
  const rect = makeRect(x, y, width, height);
  Object.defineProperty(el, 'getBoundingClientRect', {
    configurable: true,
    value: () => rect,
  });
  if (el instanceof HTMLElement) {
    Object.defineProperty(el, 'offsetWidth', { configurable: true, value: width });
    Object.defineProperty(el, 'offsetHeight', { configurable: true, value: height });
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
    altKey?: boolean;
  } = {},
): MouseEvent {
  const event = new MouseEvent(type, {
    bubbles: true,
    cancelable: true,
    composed: true,
    clientX: init.clientX ?? 0,
    clientY: init.clientY ?? 0,
    button: init.button ?? 0,
    buttons: init.buttons ?? (type === 'pointerup' ? 0 : 1),
    shiftKey: init.shiftKey ?? false,
    ctrlKey: init.ctrlKey ?? false,
    metaKey: init.metaKey ?? false,
    altKey: init.altKey ?? false,
  });
  Object.defineProperties(event, {
    pointerId: { value: init.pointerId ?? 1 },
    pointerType: { value: init.pointerType ?? 'mouse' },
    isPrimary: { value: true },
  });
  target.dispatchEvent(event);
  return event;
}

export function dispatchMouse(
  target: EventTarget,
  type: 'mousedown' | 'mousemove' | 'mouseup' | 'click' | 'dblclick' | 'contextmenu' | 'mouseenter' | 'mouseleave',
  init: MouseEventInit = {},
): MouseEvent {
  const event = new MouseEvent(type, {
    bubbles: type !== 'mouseenter' && type !== 'mouseleave',
    cancelable: true,
    composed: true,
    button: init.button ?? 0,
    ...init,
  });
  target.dispatchEvent(event);
  return event;
}

export function dispatchWheel(target: EventTarget, init: WheelEventInit = {}): WheelEvent {
  const event = new WheelEvent('wheel', {
    bubbles: true,
    cancelable: true,
    composed: true,
    ...init,
  });
  target.dispatchEvent(event);
  return event;
}

export async function mountFlow(
  props: VueFlowProps & Record<string, any>,
  children?: any,
  opts: { width?: number; height?: number; rectResolver?: (el: Element) => DOMRect | null } = {},
) {
  const width = opts.width ?? 800;
  const height = opts.height ?? 600;
  const origGetRect = HTMLElement.prototype.getBoundingClientRect;
  const spy = vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
    if (opts.rectResolver) {
      const custom = opts.rectResolver(this);
      if (custom) return custom;
    }
    if (this.classList.contains('wasm-flow') || this.classList.contains('wasm-flow__pane')) {
      return makeRect(0, 0, width, height);
    }
    return origGetRect.call(this);
  });

  let instance!: VueFlowInstance;
  let store!: any;

  const userOnInit = props.onInit;
  const Wrapper = defineComponent({
    setup() {
      return () =>
        h('div', { style: `width: ${width}px; height: ${height}px` }, [
          h(
            VueFlow,
            {
              ...props,
              onInit: (inst: VueFlowInstance) => {
                instance = inst;
                userOnInit?.(inst);
              },
            },
            children,
          ),
        ]);
    },
  });

  const m = await mountComponent(Wrapper);
  await nextTick();
  await nextTick();
  store = (m.app._instance as any)?.subTree?.component?.subTree?.children?.[0]?.component?.exposed?.store;

  return {
    container: m.container,
    app: m.app,
    instance,
    store,
    unmount: () => {
      spy.mockRestore();
      m.unmount();
    },
  };
}
