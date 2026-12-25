//! Pure-Rust core engine for WasmFlow, faithfully mirroring `@xyflow/system`.
//!
//! This crate contains all framework-independent data structures, geometry math,
//! SVG edge path generators, changeset reducers, spatial indexing, store adoption,
//! and interaction state machines (pan/zoom, drag, handle connection, node resizer,
//! and minimap).

#![deny(missing_docs)]

pub mod a11y;
pub mod changes;
pub mod edges;
pub mod error;
pub mod geometry;
pub mod graph;
pub mod interaction;
pub mod store;
pub mod types;

pub use a11y::*;
pub use changes::*;
pub use edges::*;
pub use error::*;
pub use geometry::*;
pub use graph::*;
pub use interaction::*;
pub use store::*;
pub use types::*;
