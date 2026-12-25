//! Edge, marker, and path result definitions matching `@xyflow/system`.

use crate::types::geometry::Position;
use serde::{Deserialize, Serialize};
use serde_json::Value;

/// Whether an edge can be reconnected, and on which endpoint(s).
#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash)]
pub enum Reconnectable {
    /// Disabled (`false`).
    None,
    /// Both source and target endpoints (`true`).
    Both,
    /// Source endpoint only (`"source"`).
    Source,
    /// Target endpoint only (`"target"`).
    Target,
}

impl Serialize for Reconnectable {
    fn serialize<S: serde::Serializer>(&self, serializer: S) -> Result<S::Ok, S::Error> {
        match self {
            Self::None => serializer.serialize_bool(false),
            Self::Both => serializer.serialize_bool(true),
            Self::Source => serializer.serialize_str("source"),
            Self::Target => serializer.serialize_str("target"),
        }
    }
}

impl<'de> Deserialize<'de> for Reconnectable {
    fn deserialize<D: serde::Deserializer<'de>>(deserializer: D) -> Result<Self, D::Error> {
        let val = Value::deserialize(deserializer)?;
        match val {
            Value::Bool(true) => Ok(Self::Both),
            Value::Bool(false) => Ok(Self::None),
            Value::String(s) if s == "source" => Ok(Self::Source),
            Value::String(s) if s == "target" => Ok(Self::Target),
            _ => Err(serde::de::Error::custom(
                "expected boolean, 'source', or 'target'",
            )),
        }
    }
}

/// Built-in edge marker shapes.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum MarkerType {
    /// Open arrowhead polyline.
    Arrow,
    /// Filled triangular arrowhead.
    ArrowClosed,
}

/// Detailed SVG marker configuration.
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct EdgeMarker {
    /// Marker shape (`arrow` or `arrowclosed`).
    #[serde(rename = "type")]
    pub marker_type: MarkerType,
    /// Stroke/fill color override.
    #[serde(skip_serializing_if = "Option::is_none")]
    pub color: Option<String>,
    /// Marker width.
    #[serde(skip_serializing_if = "Option::is_none")]
    pub width: Option<f64>,
    /// Marker height.
    #[serde(skip_serializing_if = "Option::is_none")]
    pub height: Option<f64>,
    /// SVG `markerUnits` attribute.
    #[serde(skip_serializing_if = "Option::is_none")]
    pub marker_units: Option<String>,
    /// SVG `orient` attribute.
    #[serde(skip_serializing_if = "Option::is_none")]
    pub orient: Option<String>,
    /// Stroke width override.
    #[serde(skip_serializing_if = "Option::is_none")]
    pub stroke_width: Option<f64>,
}

/// Edge marker specified either as a named SVG marker ID or as a configuration object.
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(untagged)]
pub enum EdgeMarkerType {
    /// Direct marker ID reference.
    Named(String),
    /// Structured marker configuration.
    Config(EdgeMarker),
}

/// Resolved marker definition including its deterministic SVG `<marker id="...">`.
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct MarkerProps {
    /// Deterministic SVG marker ID.
    pub id: String,
    /// Marker shape.
    #[serde(rename = "type")]
    pub marker_type: MarkerType,
    /// Marker color.
    #[serde(skip_serializing_if = "Option::is_none")]
    pub color: Option<String>,
    /// Marker width.
    #[serde(skip_serializing_if = "Option::is_none")]
    pub width: Option<f64>,
    /// Marker height.
    #[serde(skip_serializing_if = "Option::is_none")]
    pub height: Option<f64>,
    /// SVG `markerUnits`.
    #[serde(skip_serializing_if = "Option::is_none")]
    pub marker_units: Option<String>,
    /// SVG `orient`.
    #[serde(skip_serializing_if = "Option::is_none")]
    pub orient: Option<String>,
    /// Stroke width.
    #[serde(skip_serializing_if = "Option::is_none")]
    pub stroke_width: Option<f64>,
}

/// Connection line path rendering style.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, Default, Serialize, Deserialize)]
pub enum ConnectionLineType {
    /// Cubic bezier curve (`"default"`).
    #[default]
    #[serde(rename = "default")]
    Bezier,
    /// Direct straight segment (`"straight"`).
    #[serde(rename = "straight")]
    Straight,
    /// Orthogonal right-angle path (`"step"`).
    #[serde(rename = "step")]
    Step,
    /// Orthogonal rounded-corner path (`"smoothstep"`).
    #[serde(rename = "smoothstep")]
    SmoothStep,
    /// Simplified cubic bezier curve (`"simplebezier"`).
    #[serde(rename = "simplebezier")]
    SimpleBezier,
}

/// Framework-independent edge data structure mirroring `EdgeBase`.
#[derive(Debug, Clone, PartialEq, Default, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Edge {
    /// Unique identifier of the edge.
    pub id: String,
    /// Edge renderer type key.
    #[serde(rename = "type", skip_serializing_if = "Option::is_none")]
    pub edge_type: Option<String>,
    /// Source node ID.
    pub source: String,
    /// Target node ID.
    pub target: String,
    /// Optional source handle ID.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub source_handle: Option<String>,
    /// Optional target handle ID.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub target_handle: Option<String>,
    /// Whether the edge renders a dashed marching-ants animation.
    #[serde(skip_serializing_if = "Option::is_none")]
    pub animated: Option<bool>,
    /// Whether the edge is hidden.
    #[serde(skip_serializing_if = "Option::is_none")]
    pub hidden: Option<bool>,
    /// Whether the edge can be deleted.
    #[serde(skip_serializing_if = "Option::is_none")]
    pub deletable: Option<bool>,
    /// Whether the edge can be selected.
    #[serde(skip_serializing_if = "Option::is_none")]
    pub selectable: Option<bool>,
    /// Whether the edge can be reconnected.
    #[serde(skip_serializing_if = "Option::is_none")]
    pub reconnectable: Option<Reconnectable>,
    /// Arbitrary JSON payload for custom edge renderers.
    #[serde(skip_serializing_if = "Option::is_none")]
    pub data: Option<Value>,
    /// Whether the edge is currently selected.
    #[serde(skip_serializing_if = "Option::is_none")]
    pub selected: Option<bool>,
    /// Start marker definition.
    #[serde(skip_serializing_if = "Option::is_none")]
    pub marker_start: Option<EdgeMarkerType>,
    /// End marker definition.
    #[serde(skip_serializing_if = "Option::is_none")]
    pub marker_end: Option<EdgeMarkerType>,
    /// User-supplied z-index override.
    #[serde(skip_serializing_if = "Option::is_none")]
    pub z_index: Option<f64>,
    /// Custom accessible label.
    #[serde(skip_serializing_if = "Option::is_none")]
    pub aria_label: Option<String>,
    /// Width of the invisible hit-target stroke.
    #[serde(skip_serializing_if = "Option::is_none")]
    pub interaction_width: Option<f64>,
    /// Optional edge label JSON/string.
    #[serde(skip_serializing_if = "Option::is_none")]
    pub label: Option<Value>,
    /// Optional inline style object.
    #[serde(skip_serializing_if = "Option::is_none")]
    pub style: Option<Value>,
    /// Optional CSS class name.
    #[serde(skip_serializing_if = "Option::is_none")]
    pub class_name: Option<String>,
    /// Optional edge path options (curvature, borderRadius, offset, stepPosition).
    #[serde(skip_serializing_if = "Option::is_none")]
    pub path_options: Option<Value>,
}

/// Resolved flow-space anchor endpoints and sides for an edge.
#[derive(Debug, Clone, Copy, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct EdgePosition {
    /// Source handle X coordinate.
    pub source_x: f64,
    /// Source handle Y coordinate.
    pub source_y: f64,
    /// Target handle X coordinate.
    pub target_x: f64,
    /// Target handle Y coordinate.
    pub target_y: f64,
    /// Source handle outward side.
    pub source_position: Position,
    /// Target handle outward side.
    pub target_position: Position,
}

/// Output of every edge path generator: SVG `d` string, label center, and offsets.
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct EdgePathResult {
    /// SVG `<path d="...">` string.
    pub path: String,
    /// Recommended label X coordinate.
    pub label_x: f64,
    /// Recommended label Y coordinate.
    pub label_y: f64,
    /// Absolute X distance from source to label center.
    pub offset_x: f64,
    /// Absolute Y distance from source to label center.
    pub offset_y: f64,
}

/// Options for [`crate::edges::get_bezier_path`].
#[derive(Debug, Clone, Copy, PartialEq, Serialize, Deserialize)]
pub struct BezierPathOptions {
    /// Curvature factor (defaults to `0.25`).
    pub curvature: Option<f64>,
}

/// Options for [`crate::edges::get_smooth_step_path`].
#[derive(Debug, Clone, Copy, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct SmoothStepPathOptions {
    /// Minimum offset from handle before bending (defaults to `20.0`).
    pub offset: Option<f64>,
    /// Corner bend radius (defaults to `5.0`).
    pub border_radius: Option<f64>,
    /// Position of the perpendicular bend in `[0, 1]` (defaults to `0.5`).
    pub step_position: Option<f64>,
}

/// Options for [`crate::edges::get_step_path`].
#[derive(Debug, Clone, Copy, PartialEq, Serialize, Deserialize)]
pub struct StepPathOptions {
    /// Minimum offset from handle before bending (defaults to `20.0`).
    pub offset: Option<f64>,
}

/// Batched geometry computed in WASM for a single visible edge.
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ComputedEdgeGeometry {
    /// Edge ID.
    pub id: String,
    /// Resolved handle positions and sides.
    pub position: EdgePosition,
    /// Computed SVG path and label coordinates.
    pub path: EdgePathResult,
    /// Computed z-index.
    pub z_index: f64,
}
