//! Error types and upstream-compatible error codes/messages for WasmFlow.

use crate::types::HandleType;
use thiserror::Error;

/// Top-level error type returned by fallible `wasmflow-core` operations.
#[derive(Debug, Error, PartialEq, Eq, Clone)]
pub enum WasmFlowError {
    /// Missing ancestor provider (`001`).
    #[error("Seems like you have not used {lib}Provider as an ancestor. Help: https://reactflow.dev/error#001")]
    MissingProvider {
        /// Library prefix (e.g. `"WasmFlow"` or `"ReactFlow"`).
        lib: String,
    },
    /// Node type not found (`003`).
    #[error("Node type \"{node_type}\" not found. Using fallback type \"default\".")]
    NodeTypeNotFound {
        /// Unknown node type name.
        node_type: String,
    },
    /// Parent container has zero dimensions (`004`).
    #[error("The parent container needs a width and a height to render the graph.")]
    EmptyContainer,
    /// Only child nodes may specify `extent: "parent"` (`005`).
    #[error("Only child nodes can use a parent extent.")]
    ParentExtentWithoutParent,
    /// Edge missing source or target (`006`).
    #[error("Can't create edge. An edge needs a source and a target.")]
    InvalidEdgeEndpoints,
    /// Target edge to reconnect was not found (`007`).
    #[error("The old edge with id={id} does not exist.")]
    EdgeNotFound {
        /// Missing edge ID.
        id: String,
    },
    /// Handle could not be resolved while creating an edge (`008`).
    #[error(
        "Couldn't create edge for {handle_type} handle id: \"{handle_id}\", edge id: {edge_id}."
    )]
    HandleNotFound {
        /// Handle kind (`source` or `target`).
        handle_type: HandleType,
        /// Missing handle ID or empty string.
        handle_id: String,
        /// Edge ID referencing the handle.
        edge_id: String,
    },
    /// Marker type does not exist (`009`).
    #[error("Marker type \"{marker_type}\" doesn't exist.")]
    MarkerTypeNotFound {
        /// Unknown marker type.
        marker_type: String,
    },
    /// Handle rendered without enclosing node ID (`010`).
    #[error("Handle: No node id found. Make sure to only use a Handle inside a custom Node.")]
    MissingNodeIdForHandle,
    /// Edge type not found (`011`).
    #[error("Edge type \"{edge_type}\" not found. Using fallback type \"default\".")]
    EdgeTypeNotFound {
        /// Unknown edge type name.
        edge_type: String,
    },
    /// Node ID does not exist (`012`).
    #[error("Node with id \"{id}\" does not exist, it may have been removed.")]
    NodeNotFound {
        /// Missing node ID.
        id: String,
    },
    /// Attempted to drag an uninitialized node (`015`).
    #[error("It seems that you are trying to drag a node that is not initialized. Please use onNodesChange as explained in the docs.")]
    UninitializedNodeDrag,
    /// Edge ID does not exist (`016`).
    #[error("Edge with id \"{id}\" does not exist, it may have been removed.")]
    MissingEdge {
        /// Missing edge ID.
        id: String,
    },
    /// Parent node referenced by `parentId` does not exist.
    #[error("Parent node with id \"{parent_id}\" does not exist.")]
    ParentNodeNotFound {
        /// Missing parent node ID.
        parent_id: String,
    },
    /// Invalid padding specification string.
    #[error("The padding value \"{value}\" is invalid. Please provide a number or a string with a valid unit (px or %).")]
    InvalidPadding {
        /// Invalid padding input.
        value: String,
    },
    /// Internal serialization or deserialization failure.
    #[error("Serialization error: {0}")]
    Serialization(String),
}

impl WasmFlowError {
    /// Returns the upstream `xyflow` numeric error code string when applicable.
    #[must_use]
    pub const fn code(&self) -> Option<&'static str> {
        match self {
            Self::MissingProvider { .. } => Some("001"),
            Self::NodeTypeNotFound { .. } => Some("003"),
            Self::EmptyContainer => Some("004"),
            Self::ParentExtentWithoutParent => Some("005"),
            Self::InvalidEdgeEndpoints => Some("006"),
            Self::EdgeNotFound { .. } => Some("007"),
            Self::HandleNotFound { .. } => Some("008"),
            Self::MarkerTypeNotFound { .. } => Some("009"),
            Self::MissingNodeIdForHandle => Some("010"),
            Self::EdgeTypeNotFound { .. } => Some("011"),
            Self::NodeNotFound { .. } => Some("012"),
            Self::UninitializedNodeDrag => Some("015"),
            Self::MissingEdge { .. } => Some("016"),
            Self::ParentNodeNotFound { .. }
            | Self::InvalidPadding { .. }
            | Self::Serialization(_) => None,
        }
    }
}

/// Non-fatal diagnostic emitted by core algorithms (matches `onError(id, message)` in xyflow).
#[derive(Debug, Clone, PartialEq, Eq, serde::Serialize, serde::Deserialize)]
pub struct Diagnostic {
    /// Upstream xyflow error code (`"001"`–`"016"`).
    pub id: String,
    /// Human-readable error message.
    pub message: String,
}

impl Diagnostic {
    /// Creates a diagnostic from a code and message.
    #[must_use]
    pub fn new(id: impl Into<String>, message: impl Into<String>) -> Self {
        Self {
            id: id.into(),
            message: message.into(),
        }
    }

    /// Converts a [`WasmFlowError`] into a [`Diagnostic`] if it has an error code.
    #[must_use]
    pub fn from_error(err: &WasmFlowError) -> Self {
        Self {
            id: err.code().unwrap_or("000").to_string(),
            message: err.to_string(),
        }
    }
}

/// Standard upstream error message formatters matching `@xyflow/system`'s `errorMessages`.
pub mod error_messages {
    use crate::types::HandleType;

    /// Error `001`: missing flow provider ancestor.
    #[must_use]
    pub fn error001(lib: &str) -> String {
        let provider = if lib == "svelte" {
            "SvelteFlowProvider"
        } else {
            "ReactFlowProvider"
        };
        format!(
            "Seems like you have not used {provider} as an ancestor. Help: https://{lib}flow.dev/error#001"
        )
    }

    /// Error `002`: recreated `nodeTypes` or `edgeTypes` object.
    #[must_use]
    pub fn error002() -> String {
        "It looks like you've created a new nodeTypes or edgeTypes object. If this wasn't on purpose please define the nodeTypes/edgeTypes outside of the component or memoize them.".to_string()
    }

    /// Error `003`: unknown node type.
    #[must_use]
    pub fn error003(node_type: &str) -> String {
        format!("Node type \"{node_type}\" not found. Using fallback type \"default\".")
    }

    /// Error `004`: parent container missing dimensions.
    #[must_use]
    pub fn error004() -> String {
        "The parent container needs a width and a height to render the graph.".to_string()
    }

    /// Error `005`: parent extent used on a root node.
    #[must_use]
    pub fn error005() -> String {
        "Only child nodes can use a parent extent.".to_string()
    }

    /// Error `006`: edge missing source or target.
    #[must_use]
    pub fn error006() -> String {
        "Can't create edge. An edge needs a source and a target.".to_string()
    }

    /// Error `007`: old edge not found during reconnect.
    #[must_use]
    pub fn error007(id: &str) -> String {
        format!("The old edge with id={id} does not exist.")
    }

    /// Error `008`: handle not found while creating edge geometry.
    #[must_use]
    pub fn error008(
        handle_type: HandleType,
        edge_id: &str,
        source_handle: Option<&str>,
        target_handle: Option<&str>,
    ) -> String {
        let missing = match handle_type {
            HandleType::Source => source_handle.unwrap_or(""),
            HandleType::Target => target_handle.unwrap_or(""),
        };
        let label = match handle_type {
            HandleType::Source => "source",
            HandleType::Target => "target",
        };
        format!("Couldn't create edge for {label} handle id: \"{missing}\", edge id: {edge_id}.")
    }

    /// Error `009`: unknown marker type.
    #[must_use]
    pub fn error009(marker_type: &str) -> String {
        format!("Marker type \"{marker_type}\" doesn't exist.")
    }

    /// Error `010`: handle rendered outside a custom node.
    #[must_use]
    pub fn error010() -> String {
        "Handle: No node id found. Make sure to only use a Handle inside a custom Node.".to_string()
    }

    /// Error `011`: unknown edge type.
    #[must_use]
    pub fn error011(edge_type: &str) -> String {
        format!("Edge type \"{edge_type}\" not found. Using fallback type \"default\".")
    }

    /// Error `012`: node ID does not exist.
    #[must_use]
    pub fn error012(id: &str) -> String {
        format!(
            "Node with id \"{id}\" does not exist, it may have been removed. This can happen when a node is deleted before the \"onNodeClick\" handler is called."
        )
    }

    /// Error `013`: stylesheet not imported.
    #[must_use]
    pub fn error013(lib: &str) -> String {
        format!(
            "It seems that you haven't loaded the styles. Please import '@xyflow/{lib}/dist/style.css' or base.css to make sure everything is working properly."
        )
    }

    /// Error `014`: `useNodeConnections` called without node ID.
    #[must_use]
    pub fn error014() -> String {
        "useNodeConnections: No node ID found. Call useNodeConnections inside a custom Node or provide a node ID.".to_string()
    }

    /// Error `015`: dragging an uninitialized node.
    #[must_use]
    pub fn error015() -> String {
        "It seems that you are trying to drag a node that is not initialized. Please use onNodesChange as explained in the docs.".to_string()
    }

    /// Error `016`: edge ID does not exist.
    #[must_use]
    pub fn error016(id: &str) -> String {
        format!(
            "Edge with id \"{id}\" does not exist, it may have been removed. This can happen when an edge is deleted before the \"onEdgeClick\" handler is called."
        )
    }
}
