//! WebAssembly bindings exposing [`wasmflow_core`] to JavaScript and TypeScript.

#![deny(missing_docs)]

/// Stateful flow engine wrapper class exposed to JavaScript.
pub mod engine;
/// Stateless utility bindings mirroring `@xyflow/system` functions.
pub mod functions;

pub use engine::*;
pub use functions::*;

use serde::{de::DeserializeOwned, Serialize};
use wasm_bindgen::prelude::*;

/// Installs a readable panic hook in the browser console when built with the `debug` feature.
#[wasm_bindgen(start)]
pub fn init_panic_hook() {
    #[cfg(feature = "debug")]
    console_error_panic_hook::set_once();
}

pub(crate) fn to_js<T: Serialize>(value: &T) -> Result<JsValue, JsValue> {
    let serializer = serde_wasm_bindgen::Serializer::json_compatible();
    value
        .serialize(&serializer)
        .map_err(|e| JsValue::from_str(&e.to_string()))
}

pub(crate) fn from_js<T: DeserializeOwned>(value: JsValue) -> Result<T, JsValue> {
    serde_wasm_bindgen::from_value(value).map_err(|e| JsValue::from_str(&e.to_string()))
}

pub(crate) fn from_js_opt<T: DeserializeOwned>(value: JsValue) -> Result<Option<T>, JsValue> {
    if value.is_undefined() || value.is_null() {
        Ok(None)
    } else {
        from_js(value).map(Some)
    }
}
