# `@wasmflow-rs/system`

Zero-D3 TypeScript SDK backed by WasmFlow's Rust/WASM core engine (`wasmflow-wasm`).

## Features

- Bundles the compiled `wasmflow_wasm_bg.wasm` module, JS glue, and TypeScript definitions under `pkg/`.
- Exposes `initWasm()` (async browser init), `initWasmSync()` (sync init from raw bytes), `WasmFlowEngine`, and stateless utility exports (`adoptUserNodes`, `updateAbsolutePositions`, edge path generators, changeset helpers, connection lookup utilities).
- Provides thin native `PointerEvent` / `WheelEvent` / `TouchEvent` / `requestAnimationFrame` DOM adapters (`WasmPanZoom`, `WasmDrag`, `WasmHandle`, `WasmResizer`, `WasmMinimap`) with Shadow DOM support.
- Ships self-contained flat `.wasm-flow*` stylesheets (`base.css`, `style.css`, `xy-theme.css`, `node-resizer.css`) with zero `@import`, zero `&` nesting, and zero `@layer` rules.

## Usage

```ts
import { initWasm, WasmFlowEngine } from '@wasmflow-rs/system';
import '@wasmflow-rs/system/dist/style.css';

await initWasm();
const engine = new WasmFlowEngine();
```

## License

MIT
