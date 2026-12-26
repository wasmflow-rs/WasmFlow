import { mount } from 'svelte';
import { initWasm } from '@wasmflow-rs/svelte';
import '@wasmflow-rs/svelte/style.css';
import './app.css';
import App from './App.svelte';

function renderLoading(rootEl: HTMLElement) {
  const wrap = document.createElement('div');
  wrap.className = 'wf-loading';
  const spinner = document.createElement('div');
  spinner.className = 'wf-spinner';
  const label = document.createElement('span');
  label.textContent = 'Initializing WasmFlow Rust/WASM engine…';
  wrap.append(spinner, label);
  rootEl.replaceChildren(wrap);
}

function renderError(rootEl: HTMLElement, err: unknown) {
  const wrap = document.createElement('div');
  wrap.className = 'wf-loading error';
  const heading = document.createElement('strong');
  heading.textContent = 'Failed to initialize WebAssembly module';
  const detail = document.createElement('pre');
  detail.textContent = String(err);
  wrap.append(heading, detail);
  rootEl.replaceChildren(wrap);
}

async function bootstrap() {
  const rootEl = document.getElementById('root');
  if (!rootEl) {
    return;
  }

  renderLoading(rootEl);

  try {
    await initWasm();
    rootEl.replaceChildren();
    mount(App, { target: rootEl });
  } catch (err) {
    renderError(rootEl, err);
  }
}

void bootstrap();
