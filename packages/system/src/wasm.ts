import init, { initSync, WasmFlowEngine } from '../pkg/wasmflow_wasm.js';
import * as wasmModule from '../pkg/wasmflow_wasm.js';

export type WasmModule = typeof wasmModule;

let initialized = false;
let initPromise: Promise<void> | null = null;

/**
 * Asynchronously initializes the WasmFlow Rust/WASM module.
 * Safe to call multiple times — subsequent calls return the same promise.
 */
export async function initWasm(
  input?: RequestInfo | URL | Response | BufferSource | WebAssembly.Module,
): Promise<void> {
  if (initialized) {
    return;
  }
  if (!initPromise) {
    initPromise = (async () => {
      if (input !== undefined) {
        await init({ module_or_path: input });
      } else {
        await init();
      }
      initialized = true;
    })().catch((err) => {
      initPromise = null;
      throw err;
    });
  }
  await initPromise;
}

/**
 * Synchronously initializes the WasmFlow Rust/WASM module from raw `.wasm` bytes.
 * Intended for Node/Vitest or environments with preloaded bytes.
 */
export function initWasmSync(bytes: BufferSource | WebAssembly.Module): void {
  if (initialized) {
    return;
  }
  initSync({ module: bytes });
  initialized = true;
}

/** Returns `true` once the WASM module has been initialized. */
export function isWasmInitialized(): boolean {
  return initialized;
}

/** Returns the initialized WASM bindings namespace or throws a descriptive error. */
export function getWasm(): WasmModule {
  if (!initialized) {
    throw new Error(
      'WasmFlow WASM engine is not initialized. Call `await initWasm()` (or `initWasmSync`) before using WasmFlow APIs.',
    );
  }
  return wasmModule;
}

export { WasmFlowEngine };
