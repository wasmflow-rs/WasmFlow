//! Node, handle, and internal node representations matching `@xyflow/system`.

use crate::types::geometry::{
    CoordinateExtent, Dimensions, MeasuredDimensions, NodeOrigin, Position, XYPosition,
};
use serde::{Deserialize, Serialize};
use serde_json::Value;

/// Z-index calculation strategy for nodes and edges.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, Default, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum ZIndexMode {
    /// Automatically elevates selections and subflow hierarchies.
    Auto,
    /// Automatically elevates selected elements only.
    #[default]
    Basic,
    /// Leaves z-index strictly under user control.
    Manual,
}

/// Whether a handle acts as a connection source or target.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum HandleType {
    /// Outgoing handle.
    Source,
    /// Incoming handle.
    Target,
}

impl std::fmt::Display for HandleType {
    fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        match self {
            Self::Source => f.write_str("source"),
            Self::Target => f.write_str("target"),
        }
    }
}

/// Boundary constraint for a node (`"parent"` or explicit `[[x1, y1], [x2, y2]]`).
#[derive(Debug, Clone, Copy, PartialEq)]
pub enum NodeExtent {
    /// Clamped inside its parent node's bounds.
    Parent,
    /// Clamped inside an explicit coordinate box.
    Coordinate(CoordinateExtent),
}

impl Serialize for NodeExtent {
    fn serialize<S: serde::Serializer>(&self, serializer: S) -> Result<S::Ok, S::Error> {
        match self {
            Self::Parent => serializer.serialize_str("parent"),
            Self::Coordinate(ext) => ext.serialize(serializer),
        }
    }
}

impl<'de> Deserialize<'de> for NodeExtent {
    fn deserialize<D: serde::Deserializer<'de>>(deserializer: D) -> Result<Self, D::Error> {
        let value = Value::deserialize(deserializer)?;
        if value.is_string() && value.as_str() == Some("parent") {
            return Ok(Self::Parent);
        }
        let ext: CoordinateExtent = serde_json::from_value(value)
            .map_err(|e| serde::de::Error::custom(format!("invalid node extent: {e}")))?;
        Ok(Self::Coordinate(ext))
    }
}

/// User-declared handle layout on [`Node::handles`].
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct NodeHandle {
    /// Optional handle identifier (unique per handle type on a node).
    #[serde(skip_serializing_if = "Option::is_none")]
    pub id: Option<String>,
    /// X offset relative to the node's top-left corner.
    pub x: f64,
    /// Y offset relative to the node's top-left corner.
    pub y: f64,
    /// Side of the node where the handle sits.
    pub position: Position,
    /// Whether this handle is a source or target.
    #[serde(rename = "type")]
    pub handle_type: HandleType,
    /// Optional handle width (defaults to `1.0` when parsing).
    #[serde(skip_serializing_if = "Option::is_none")]
    pub width: Option<f64>,
    /// Optional handle height (defaults to `1.0` when parsing).
    #[serde(skip_serializing_if = "Option::is_none")]
    pub height: Option<f64>,
}

/// Measured position and dimensions of a handle relative to its node.
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct HandleBounds {
    /// Optional handle identifier.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub id: Option<String>,
    /// Owning node ID.
    pub node_id: String,
    /// X offset relative to node origin (or absolute when returned by proximity search).
    pub x: f64,
    /// Y offset relative to node origin (or absolute when returned by proximity search).
    pub y: f64,
    /// Side of the node where the handle sits.
    pub position: Position,
    /// Whether this handle is a source or target.
    #[serde(rename = "type")]
    pub handle_type: HandleType,
    /// Handle width in flow coordinates.
    pub width: f64,
    /// Handle height in flow coordinates.
    pub height: f64,
}

/// Measured handle bounds grouped by type.
#[derive(Debug, Clone, PartialEq, Default, Serialize, Deserialize)]
pub struct NodeHandleBounds {
    /// Source handles, if any.
    #[serde(default)]
    pub source: Option<Vec<HandleBounds>>,
    /// Target handles, if any.
    #[serde(default)]
    pub target: Option<Vec<HandleBounds>>,
}

/// Framework-independent node data structure mirroring `NodeBase`.
#[derive(Debug, Clone, PartialEq, Default, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Node {
    /// Unique identifier of the node.
    pub id: String,
    /// Node type key (e.g. `"default"`, `"input"`, `"output"`, `"group"`, or custom).
    #[serde(rename = "type", skip_serializing_if = "Option::is_none")]
    pub node_type: Option<String>,
    /// Position relative to parent node (or pane if root).
    pub position: XYPosition,
    /// Arbitrary JSON payload passed to custom node renderers.
    #[serde(default = "empty_object")]
    pub data: Value,
    /// Source handle side for built-in nodes.
    #[serde(skip_serializing_if = "Option::is_none")]
    pub source_position: Option<Position>,
    /// Target handle side for built-in nodes.
    #[serde(skip_serializing_if = "Option::is_none")]
    pub target_position: Option<Position>,
    /// Whether the node is hidden from rendering.
    #[serde(skip_serializing_if = "Option::is_none")]
    pub hidden: Option<bool>,
    /// Whether the node is currently selected.
    #[serde(skip_serializing_if = "Option::is_none")]
    pub selected: Option<bool>,
    /// Whether the node is currently being dragged.
    #[serde(skip_serializing_if = "Option::is_none")]
    pub dragging: Option<bool>,
    /// Whether the node can be dragged.
    #[serde(skip_serializing_if = "Option::is_none")]
    pub draggable: Option<bool>,
    /// Whether the node can be selected.
    #[serde(skip_serializing_if = "Option::is_none")]
    pub selectable: Option<bool>,
    /// Whether handles on this node can be connected.
    #[serde(skip_serializing_if = "Option::is_none")]
    pub connectable: Option<bool>,
    /// Whether the node can be deleted.
    #[serde(skip_serializing_if = "Option::is_none")]
    pub deletable: Option<bool>,
    /// CSS selector restricting drag initiation to a child handle element.
    #[serde(skip_serializing_if = "Option::is_none")]
    pub drag_handle: Option<String>,
    /// Explicit CSS width attribute.
    #[serde(skip_serializing_if = "Option::is_none")]
    pub width: Option<f64>,
    /// Explicit CSS height attribute.
    #[serde(skip_serializing_if = "Option::is_none")]
    pub height: Option<f64>,
    /// Initial fallback width before DOM measurement.
    #[serde(skip_serializing_if = "Option::is_none")]
    pub initial_width: Option<f64>,
    /// Initial fallback height before DOM measurement.
    #[serde(skip_serializing_if = "Option::is_none")]
    pub initial_height: Option<f64>,
    /// Optional parent node ID for subflows.
    #[serde(skip_serializing_if = "Option::is_none")]
    pub parent_id: Option<String>,
    /// User-supplied z-index override.
    #[serde(skip_serializing_if = "Option::is_none")]
    pub z_index: Option<f64>,
    /// Movement boundary constraint (`"parent"` or coordinate box).
    #[serde(skip_serializing_if = "Option::is_none")]
    pub extent: Option<NodeExtent>,
    /// Whether dragging/resizing this child expands its parent node.
    #[serde(skip_serializing_if = "Option::is_none")]
    pub expand_parent: Option<bool>,
    /// Custom accessible label.
    #[serde(skip_serializing_if = "Option::is_none")]
    pub aria_label: Option<String>,
    /// Anchor origin `[ox, oy]` relative to node dimensions.
    #[serde(skip_serializing_if = "Option::is_none")]
    pub origin: Option<NodeOrigin>,
    /// Static declared handles (enables SSR/headless edge geometry without DOM).
    #[serde(skip_serializing_if = "Option::is_none")]
    pub handles: Option<Vec<NodeHandle>>,
    /// Measured DOM dimensions.
    #[serde(skip_serializing_if = "Option::is_none")]
    pub measured: Option<MeasuredDimensions>,
    /// Whether the node is actively being resized.
    #[serde(skip_serializing_if = "Option::is_none")]
    pub resizing: Option<bool>,
    /// Optional inline style JSON object preserved during round-trips.
    #[serde(skip_serializing_if = "Option::is_none")]
    pub style: Option<Value>,
    /// Optional CSS class name preserved during round-trips.
    #[serde(skip_serializing_if = "Option::is_none")]
    pub class_name: Option<String>,
}

fn empty_object() -> Value {
    Value::Object(serde_json::Map::new())
}

/// Internal computed state stored alongside a [`Node`].
#[derive(Debug, Clone, PartialEq, Default, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct NodeInternals {
    /// Absolute flow-space top-left position accounting for ancestors and origin.
    pub position_absolute: XYPosition,
    /// Computed effective stacking index.
    pub z: f64,
    /// Root subflow group index used in [`ZIndexMode::Auto`].
    #[serde(skip_serializing_if = "Option::is_none")]
    pub root_parent_index: Option<i64>,
    /// Measured or declared handle bounds.
    #[serde(skip_serializing_if = "Option::is_none")]
    pub handle_bounds: Option<NodeHandleBounds>,
    /// Whether this node currently has at least one child referencing it.
    pub is_parent: bool,
}

/// Internal node combining user fields with computed [`NodeInternals`].
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct InternalNode {
    /// Flattened user node fields.
    #[serde(flatten)]
    pub node: Node,
    /// Always-present measured dimensions struct.
    pub measured: MeasuredDimensions,
    /// Computed internal metadata.
    pub internals: NodeInternals,
}

impl InternalNode {
    /// Returns the effective width/height following upstream fallback order.
    #[must_use]
    pub fn dimensions(&self) -> Dimensions {
        Dimensions {
            width: self
                .measured
                .width
                .or(self.node.width)
                .or(self.node.initial_width)
                .unwrap_or(0.0),
            height: self
                .measured
                .height
                .or(self.node.height)
                .or(self.node.initial_height)
                .unwrap_or(0.0),
        }
    }

    /// Returns whether this node is hidden.
    #[must_use]
    pub fn is_hidden(&self) -> bool {
        self.node.hidden.unwrap_or(false)
    }

    /// Returns whether this node is selected.
    #[must_use]
    pub fn is_selected(&self) -> bool {
        self.node.selected.unwrap_or(false)
    }

    /// Returns whether this node is currently dragging.
    #[must_use]
    pub fn is_dragging(&self) -> bool {
        self.node.dragging.unwrap_or(false)
    }

    /// Returns whether this node is initialized for edge positioning.
    #[must_use]
    pub fn is_initialized_for_edge(&self) -> bool {
        let has_handles = self.internals.handle_bounds.is_some()
            || self.node.handles.as_ref().is_some_and(|h| !h.is_empty());
        let has_width = self
            .measured
            .width
            .or(self.node.width)
            .or(self.node.initial_width)
            .is_some_and(|w| w != 0.0);
        has_handles && has_width
    }
}

/// Snapshot of a node actively being dragged by `DragEngine`.
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct NodeDragItem {
    /// Node ID.
    pub id: String,
    /// Current relative position.
    pub position: XYPosition,
    /// Offset from node's absolute top-left to pointer when drag started.
    pub distance: XYPosition,
    /// Measured dimensions at drag start.
    pub measured: Dimensions,
    /// Current absolute position.
    pub position_absolute: XYPosition,
    /// Optional boundary constraint.
    #[serde(skip_serializing_if = "Option::is_none")]
    pub extent: Option<NodeExtent>,
    /// Optional parent node ID.
    #[serde(skip_serializing_if = "Option::is_none")]
    pub parent_id: Option<String>,
    /// Optional origin override.
    #[serde(skip_serializing_if = "Option::is_none")]
    pub origin: Option<NodeOrigin>,
    /// Whether dragging expands the parent node.
    #[serde(skip_serializing_if = "Option::is_none")]
    pub expand_parent: Option<bool>,
    /// Whether dragging is currently active.
    #[serde(skip_serializing_if = "Option::is_none")]
    pub dragging: Option<bool>,
}
