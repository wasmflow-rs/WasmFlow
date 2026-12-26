# Astro Example

Standalone reference template demonstrating `@wasmflow-rs/react` and `@wasmflow-rs/svelte` inside Astro with client hydration and `initWasm()`.

> Note: This template is excluded from `pnpm-workspace.yaml` so it remains an independent Astro project reference.

## Usage

Build the WasmFlow workspace packages first from the repository root:

```sh
pnpm run build
```

Then install and start the Astro dev server from this directory:

```sh
cd examples/astro-example
pnpm install
pnpm dev
```

## Notes

- Both React (`WasmFlow`, also exported as the `ReactFlow` alias) and Svelte 5 (`SvelteFlow`) components call `initWasm()` inside client lifecycle hooks (`useEffect` / `onMount`) so SSR completes cleanly without instantiating WebAssembly on the server.
- `astro.config.mjs` sets `vite.optimizeDeps.exclude: ['@wasmflow-rs/system']` so Vite serves the generated `.wasm` asset cleanly in dev mode.
