//! Connection types, validation modes, and in-progress connection state.

use crate::types::geometry::{Position, XYPosition};
use crate::types::node::{HandleBounds, InternalNode};
use serde::{Deserialize, Serialize};

/// Minimal description of a connection between two node handles.
#[derive(Debug, Clone, PartialEq, Eq, Hash, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Connection {
    /// Source node ID.
    pub source: String,
    /// Target node ID.
    pub target: String,
    /// Optional source handle ID.
    #[serde(default)]
    pub source_handle: Option<String>,
    /// Optional target handle ID.
    #[serde(default)]
    pub target_handle: Option<String>,
}

/// Connection entry augmented with the ID of the edge representing it.
#[derive(Debug, Clone, PartialEq, Eq, Hash, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct NodeConnection {
    /// Owning edge ID.
    pub edge_id: String,
    /// Source node ID.
    pub source: String,
    /// Target node ID.
    pub target: String,
    /// Optional source handle ID.
    #[serde(default)]
    pub source_handle: Option<String>,
    /// Optional target handle ID.
    #[serde(default)]
    pub target_handle: Option<String>,
}

/// Controls whether connections require strict source-to-target pairing.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, Default, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum ConnectionMode {
    /// Only source-to-target connections are allowed.
    #[default]
    Strict,
    /// Source-to-source and target-to-target connections are allowed.
    Loose,
}

/// Visual connection validation status.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum ConnectionStatus {
    /// Candidate connection is valid.
    Valid,
    /// Candidate connection is invalid.
    Invalid,
}

/// Returns `"valid"`, `"invalid"`, or `None` for an optional validity flag.
#[must_use]
pub const fn get_connection_status(is_valid: Option<bool>) -> Option<ConnectionStatus> {
    match is_valid {
        None => None,
        Some(true) => Some(ConnectionStatus::Valid),
        Some(false) => Some(ConnectionStatus::Invalid),
    }
}

/// State of an active handle drag or click connection gesture.
#[derive(Debug, Clone, PartialEq, Default, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ConnectionState {
    /// Whether a connection gesture is currently in progress.
    pub in_progress: bool,
    /// Validity of the hovered/snapped candidate handle, if any.
    pub is_valid: Option<bool>,
    /// Start point in flow coordinates.
    pub from: Option<XYPosition>,
    /// Start handle metadata.
    pub from_handle: Option<HandleBounds>,
    /// Side of the start handle.
    pub from_position: Option<Position>,
    /// Start internal node.
    pub from_node: Option<InternalNode>,
    /// Current target point in screen (pane-relative) coordinates while active,
    /// or flow coordinates when finalized.
    pub to: Option<XYPosition>,
    /// Candidate target handle metadata, if snapped/hovered.
    pub to_handle: Option<HandleBounds>,
    /// Side of the target handle.
    pub to_position: Option<Position>,
    /// Candidate target internal node.
    pub to_node: Option<InternalNode>,
    /// Pointer position relative to the pane in screen coordinates.
    pub pointer: Option<XYPosition>,
}

impl ConnectionState {
    /// Returns an idle connection state with `in_progress = false`.
    #[must_use]
    pub fn idle() -> Self {
        Self::default()
    }
}
