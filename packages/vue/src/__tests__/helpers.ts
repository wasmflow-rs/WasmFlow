import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { createApp, h, nextTick, type Component } from 'vue';
import { initWasmSync } from '../index';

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
