import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { initWasm } from '@wasmflow-rs/react';
import '@wasmflow-rs/react/style.css';
import './gallery.css';
import { App } from './App';

async function bootstrap() {
  const rootEl = document.getElementById('root');
  if (!rootEl) {
    return;
  }
  const root = createRoot(rootEl);
  root.render(
    <div className="wf-loading">
      <div className="wf-spinner" />
      <span>Initializing WasmFlow Rust/WASM engine…</span>
    </div>,
  );

  try {
    await initWasm();
    root.render(
      <StrictMode>
        <App />
      </StrictMode>,
    );
  } catch (err) {
    root.render(
      <div className="wf-loading error">
        <strong>Failed to initialize WebAssembly module</strong>
        <pre>{String(err)}</pre>
      </div>,
    );
  }
}

void bootstrap();
