//! Edge path calculations, handle placement, markers, and edge list helpers.

pub mod bezier;
pub mod marker;
pub mod positions;
pub mod smoothstep;
pub mod straight;

pub use bezier::*;
pub use marker::*;
pub use positions::*;
pub use smoothstep::*;
pub use straight::*;

use crate::error::{error_messages, Diagnostic};
use crate::geometry::{
    box_to_rect, get_bounds_of_boxes, get_overlapping_area, internal_node_to_box,
};
use crate::types::{Connection, Edge, InternalNode, Rect, Transform, ZIndexMode};

/// Returns `(center_x, center_y, offset_x, offset_y)` for straight or simple edges.
#[must_use]
pub fn get_edge_center(
    source_x: f64,
    source_y: f64,
    target_x: f64,
    target_y: f64,
) -> (f64, f64, f64, f64) {
    let x_offset = (target_x - source_x).abs() / 2.0;
    let center_x = if target_x < source_x {
        target_x + x_offset
    } else {
        target_x - x_offset
    };

    let y_offset = (target_y - source_y).abs() / 2.0;
    let center_y = if target_y < source_y {
        target_y + y_offset
    } else {
        target_y - y_offset
    };

    (center_x, center_y, x_offset, y_offset)
}

/// Computes the stacking z-index for an edge respecting `z_index_mode`, selection, and subflows.
#[must_use]
pub fn get_elevated_edge_z_index(
    source_node: &InternalNode,
    target_node: &InternalNode,
    selected: bool,
    z_index: f64,
    elevate_on_select: bool,
    z_index_mode: ZIndexMode,
) -> f64 {
    if z_index_mode == ZIndexMode::Manual {
        return z_index;
    }

    let edge_z = if elevate_on_select && selected {
        z_index + 1000.0
    } else {
        z_index
    };
    let source_z = if source_node.node.parent_id.is_some()
        || (elevate_on_select && source_node.is_selected())
    {
        source_node.internals.z
    } else {
        0.0
    };
    let target_z = if target_node.node.parent_id.is_some()
        || (elevate_on_select && target_node.is_selected())
    {
        target_node.internals.z
    } else {
        0.0
    };

    edge_z + source_z.max(target_z)
}

/// Returns `true` if the bounding box spanning `source_node` and `target_node` overlaps the viewport.
#[must_use]
pub fn is_edge_visible(
    source_node: &InternalNode,
    target_node: &InternalNode,
    width: f64,
    height: f64,
    transform: Transform,
) -> bool {
    let mut edge_box = get_bounds_of_boxes(
        internal_node_to_box(source_node),
        internal_node_to_box(target_node),
    );

    if edge_box.x == edge_box.x2 {
        edge_box.x2 += 1.0;
    }
    if edge_box.y == edge_box.y2 {
        edge_box.y2 += 1.0;
    }

    let view_rect = Rect {
        x: -transform[0] / transform[2],
        y: -transform[1] / transform[2],
        width: width / transform[2],
        height: height / transform[2],
    };

    get_overlapping_area(view_rect, box_to_rect(edge_box)) > 0.0
}

/// Default deterministic edge ID generator matching upstream `getEdgeId`.
#[must_use]
pub fn get_edge_id(
    source: &str,
    source_handle: Option<&str>,
    target: &str,
    target_handle: Option<&str>,
) -> String {
    format!(
        "xy-edge__{source}{}-{target}{}",
        source_handle.unwrap_or(""),
        target_handle.unwrap_or("")
    )
}

fn connection_exists(candidate: &Edge, edges: &[Edge]) -> bool {
    edges.iter().any(|el| {
        el.source == candidate.source
            && el.target == candidate.target
            && normalize_handle(el.source_handle.as_deref())
                == normalize_handle(candidate.source_handle.as_deref())
            && normalize_handle(el.target_handle.as_deref())
                == normalize_handle(candidate.target_handle.as_deref())
    })
}

fn normalize_handle(handle: Option<&str>) -> Option<&str> {
    handle.filter(|h| !h.is_empty())
}

/// Adds an edge to `edges`, validating endpoints and deduplicating matching connections.
///
/// Returns `(next_edges, optional_diagnostic)`.
#[must_use]
pub fn add_edge(edge: Edge, edges: &[Edge]) -> (Vec<Edge>, Option<Diagnostic>) {
    let (items, diag, _) = add_edge_checked(edge, edges);
    (items, diag)
}

/// Adds an edge to `edges`, also reporting whether the slice actually changed.
///
/// Returns `(next_edges, optional_diagnostic, changed)`.
#[must_use]
pub fn add_edge_checked(mut edge: Edge, edges: &[Edge]) -> (Vec<Edge>, Option<Diagnostic>, bool) {
    if edge.source.is_empty() || edge.target.is_empty() {
        return (
            edges.to_vec(),
            Some(Diagnostic::new("006", error_messages::error006())),
            false,
        );
    }

    if edge.id.is_empty() {
        edge.id = get_edge_id(
            &edge.source,
            edge.source_handle.as_deref(),
            &edge.target,
            edge.target_handle.as_deref(),
        );
    }

    if connection_exists(&edge, edges) {
        return (edges.to_vec(), None, false);
    }

    // Strip empty-equivalent null handles (`None` is omitted on serialization).
    let mut next = edges.to_vec();
    next.push(edge);
    (next, None, true)
}

/// Reconnects an existing edge identified by `old_edge.id` to `new_connection`.
///
/// Returns `(next_edges, optional_diagnostic)`.
#[must_use]
pub fn reconnect_edge(
    old_edge: &Edge,
    new_connection: &Connection,
    edges: &[Edge],
    should_replace_id: bool,
) -> (Vec<Edge>, Option<Diagnostic>) {
    let (items, diag, _) =
        reconnect_edge_checked(old_edge, new_connection, edges, should_replace_id, None);
    (items, diag)
}

/// Reconnects an existing edge with optional custom ID and change indicator.
///
/// Returns `(next_edges, optional_diagnostic, changed)`.
#[must_use]
pub fn reconnect_edge_checked(
    old_edge: &Edge,
    new_connection: &Connection,
    edges: &[Edge],
    should_replace_id: bool,
    custom_id: Option<&str>,
) -> (Vec<Edge>, Option<Diagnostic>, bool) {
    if new_connection.source.is_empty() || new_connection.target.is_empty() {
        return (
            edges.to_vec(),
            Some(Diagnostic::new("006", error_messages::error006())),
            false,
        );
    }

    if !edges.iter().any(|e| e.id == old_edge.id) {
        return (
            edges.to_vec(),
            Some(Diagnostic::new(
                "007",
                error_messages::error007(&old_edge.id),
            )),
            false,
        );
    }

    let mut updated = old_edge.clone();
    if should_replace_id {
        updated.id = match custom_id {
            Some(id) => id.to_string(),
            None => get_edge_id(
                &new_connection.source,
                new_connection.source_handle.as_deref(),
                &new_connection.target,
                new_connection.target_handle.as_deref(),
            ),
        };
    }
    updated.source = new_connection.source.clone();
    updated.target = new_connection.target.clone();
    updated.source_handle = new_connection.source_handle.clone();
    updated.target_handle = new_connection.target_handle.clone();

    let mut next: Vec<Edge> = edges
        .iter()
        .filter(|e| e.id != old_edge.id)
        .cloned()
        .collect();
    next.push(updated);
    (next, None, true)
}
