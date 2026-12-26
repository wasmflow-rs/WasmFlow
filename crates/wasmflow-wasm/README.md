# `wasmflow-wasm`

`wasm-bindgen` WebAssembly bindings exposing [`wasmflow-core`](https://crates.io/crates/wasmflow-core) to JavaScript and TypeScript for **WasmFlow**.

## What's Included

- **`WasmFlowEngine`**: Stateful graph store, `SpatialGrid`, and interaction controllers (`PanZoom`, `Drag`, `Connection`, `NodeResizer`, `MiniMap`) compiled to `wasm32-unknown-unknown`.
- **Stateless Utility Exports**: Edge path generators (`getBezierPath`, `getSimpleBezierPath`, `getSmoothStepPath`, `getStepPath`, `getStraightPath`), geometry/bounds helpers, changeset reducers, `computeAdoptedInternals`, `computeAbsolutePositions`, `getHandlePosition`, `getEdgePosition`, `isEdgeVisible`, and deterministic marker IDs.
- **Optional `debug` Feature**: Enables `console_error_panic_hook` for readable panic stack traces in development builds (`default = []`).
- **Quality Guarantees**: `#![deny(missing_docs)]` and zero `.unwrap()` / `.expect()` outside tests.

## Building for the Web

```bash
cargo build -p wasmflow-wasm --target wasm32-unknown-unknown --release
wasm-bindgen --target web --out-dir pkg --out-name wasmflow_wasm \
  target/wasm32-unknown-unknown/release/wasmflow_wasm.wasm
```

For TypeScript/browser apps, prefer `@wasmflow-rs/system` (which bundles the generated `pkg/` artifacts and native DOM adapters) or the framework packages (`@wasmflow-rs/react`, `@wasmflow-rs/svelte`, `@wasmflow-rs/vue`).

## License

MIT
