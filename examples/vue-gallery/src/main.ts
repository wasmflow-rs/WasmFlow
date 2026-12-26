import { createApp, h } from 'vue';
import { initWasm } from '@wasmflow-rs/vue';
import '@wasmflow-rs/vue/style.css';
import './app.css';
import App from './App.vue';

function renderLoading() {
  const el = document.getElementById('root');
  if (!el) return;
  el.innerHTML =
    '<div class="wf-loading"><div class="wf-spinner"></div><span>Initializing WasmFlow Rust/WASM engine…</span></div>';
}

function renderError(err: unknown) {
  const el = document.getElementById('root');
  if (!el) return;
  const wrapper = document.createElement('div');
  wrapper.className = 'wf-loading error';
  const title = document.createElement('strong');
  title.textContent = 'Failed to initialize WebAssembly module';
  const pre = document.createElement('pre');
  pre.textContent = String(err);
  wrapper.appendChild(title);
  wrapper.appendChild(pre);
  el.replaceChildren(wrapper);
}

async function bootstrap() {
  renderLoading();
  try {
    await initWasm();
    const rootEl = document.getElementById('root');
    if (!rootEl) return;
    rootEl.replaceChildren();
    createApp({ render: () => h(App) }).mount(rootEl);
  } catch (err) {
    renderError(err);
  }
}

void bootstrap();
