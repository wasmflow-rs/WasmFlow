//! Graph traversal, bounds, intersection, deletion cascade, and parent-extent helpers.

pub mod spatial;
pub use spatial::SpatialGrid;

use crate::error::{error_messages, Diagnostic};
use crate::geometry::{
    box_to_rect, clamp_position, get_bounds_of_boxes, get_node_dimensions,
    get_rects_overlapping_area, internal_node_to_box, internal_node_to_rect, node_to_box,
};
use crate::types::{
    Box2D, CoordinateExtent, Edge, InternalNode, Node, NodeExtent, NodeOrigin, Rect, Transform,
    XYPosition,
};
use indexmap::{IndexMap, IndexSet};
use rustc_hash::{FxHashMap, FxHashSet};
use std::collections::VecDeque;

/// Returns all target nodes connected via outgoing edges from `node_id`.
#[must_use]
pub fn get_outgoers(node_id: &str, nodes: &[Node], edges: &[Edge]) -> Vec<Node> {
    if node_id.is_empty() {
        return Vec::new();
    }
    let outgoer_ids: FxHashSet<&str> = edges
        .iter()
        .filter(|e| e.source == node_id)
        .map(|e| e.target.as_str())
        .collect();
    nodes
        .iter()
        .filter(|n| outgoer_ids.contains(n.id.as_str()))
        .cloned()
        .collect()
}

/// Returns all source nodes connected via incoming edges to `node_id`.
#[must_use]
pub fn get_incomers(node_id: &str, nodes: &[Node], edges: &[Edge]) -> Vec<Node> {
    if node_id.is_empty() {
        return Vec::new();
    }
    let incomer_ids: FxHashSet<&str> = edges
        .iter()
        .filter(|e| e.target == node_id)
        .map(|e| e.source.as_str())
        .collect();
    nodes
        .iter()
        .filter(|n| incomer_ids.contains(n.id.as_str()))
        .cloned()
        .collect()
}

/// Returns all edges where either `source` or `target` matches a node ID in `node_ids`.
#[must_use]
pub fn get_connected_edges(node_ids: &[&str], edges: &[Edge]) -> Vec<Edge> {
    let ids: FxHashSet<&str> = node_ids.iter().copied().collect();
    edges
        .iter()
        .filter(|e| ids.contains(e.source.as_str()) || ids.contains(e.target.as_str()))
        .cloned()
        .collect()
}

/// Computes the bounding [`Rect`] enclosing `nodes`, using `node_lookup` when provided for subflow accuracy.
#[must_use]
pub fn get_nodes_bounds(
    nodes: &[Node],
    node_origin: NodeOrigin,
    node_lookup: Option<&IndexMap<String, InternalNode>>,
) -> Rect {
    if nodes.is_empty() {
        return Rect::default();
    }
    let mut box2d = Box2D::empty();
    let mut found = false;

    for node in nodes {
        let candidate_box = if let Some(lookup) = node_lookup {
            lookup.get(&node.id).map(internal_node_to_box)
        } else {
            Some(node_to_box(node, node_origin))
        };
        if let Some(b) = candidate_box {
            box2d = get_bounds_of_boxes(box2d, b);
            found = true;
        }
    }

    if found {
        box_to_rect(box2d)
    } else {
        Rect::default()
    }
}

/// Computes the bounding [`Rect`] enclosing all internal nodes passing `filter`.
#[must_use]
pub fn get_internal_nodes_bounds(
    node_lookup: &IndexMap<String, InternalNode>,
    filter: impl Fn(&InternalNode) -> bool,
) -> Rect {
    let mut box2d = Box2D::empty();
    let mut found = false;

    for node in node_lookup.values() {
        if filter(node) {
            box2d = get_bounds_of_boxes(box2d, internal_node_to_box(node));
            found = true;
        }
    }

    if found {
        box_to_rect(box2d)
    } else {
        Rect::default()
    }
}

/// Returns all internal node IDs visible or inside the pane-space selection rectangle `rect`.
#[must_use]
pub fn get_nodes_inside(
    node_lookup: &IndexMap<String, InternalNode>,
    rect: Rect,
    transform: Transform,
    partially: bool,
    exclude_non_selectable: bool,
    spatial_grid: Option<&SpatialGrid>,
) -> Vec<String> {
    let pane_x = (rect.x - transform[0]) / transform[2];
    let pane_y = (rect.y - transform[1]) / transform[2];
    let pane_width = rect.width / transform[2];
    let pane_height = rect.height / transform[2];

    let check_node = |node: &InternalNode| -> bool {
        if node.is_hidden() || (exclude_non_selectable && !node.node.selectable.unwrap_or(true)) {
            return false;
        }

        let dims = node.dimensions();
        let pos = node.internals.position_absolute;
        let overlapping_area = get_rects_overlapping_area(
            pane_x,
            pane_y,
            pane_width,
            pane_height,
            pos.x,
            pos.y,
            dims.width,
            dims.height,
        );
        let area = dims.width * dims.height;
        let partially_visible = partially && overlapping_area > 0.0;
        let force_initial_render = node.internals.handle_bounds.is_none();
        let is_visible = force_initial_render || partially_visible || overlapping_area >= area;
        is_visible || node.is_dragging()
    };

    if let Some(grid) = spatial_grid {
        let query = Rect::new(pane_x, pane_y, pane_width, pane_height);
        if let Some(candidates) = grid.query_rect_with_always(&query) {
            let mut matched: Vec<(usize, &str)> = Vec::with_capacity(candidates.len());
            for id in candidates {
                if let Some((idx, _, node)) = node_lookup.get_full(id) {
                    if check_node(node) {
                        matched.push((idx, node.node.id.as_str()));
                    }
                }
            }
            matched.sort_unstable_by_key(|(idx, _)| *idx);
            return matched.into_iter().map(|(_, id)| id.to_string()).collect();
        }

        let mut included: FxHashSet<&str> = grid.query_rect_refs(&query).into_iter().collect();

        // Fallback when spatial grid does not track always-included nodes (standalone callers).
        let mut result = Vec::new();
        for node in node_lookup.values() {
            if node.is_hidden() {
                continue;
            }
            if (node.internals.handle_bounds.is_none()
                || node.is_dragging()
                || included.remove(node.node.id.as_str()))
                && check_node(node)
            {
                result.push(node.node.id.clone());
            }
        }
        return result;
    }

    node_lookup
        .values()
        .filter(|node| check_node(node))
        .map(|node| node.node.id.clone())
        .collect()
}

/// Checks whether `rect` intersects with `area`, either partially or completely.
#[must_use]
pub fn is_rect_intersecting(rect: Rect, area: Rect, partially: bool) -> bool {
    let overlapping_area = get_rects_overlapping_area(
        rect.x,
        rect.y,
        rect.width,
        rect.height,
        area.x,
        area.y,
        area.width,
        area.height,
    );
    if partially {
        overlapping_area > 0.0
    } else {
        overlapping_area >= rect.width * rect.height
    }
}

/// Returns all internal node IDs intersecting `area` (excluding optional `self_id`).
#[must_use]
pub fn get_intersecting_node_ids(
    node_lookup: &IndexMap<String, InternalNode>,
    area: Rect,
    partially: bool,
    exclude_id: Option<&str>,
    spatial_grid: Option<&SpatialGrid>,
) -> Vec<String> {
    if let Some(grid) = spatial_grid {
        let candidates = grid.query_rect(&area);
        let mut out = Vec::new();
        for id in candidates {
            if exclude_id == Some(id.as_str()) {
                continue;
            }
            if let Some(node) = node_lookup.get(&id) {
                if is_rect_intersecting(internal_node_to_rect(node), area, partially) {
                    out.push(id);
                }
            }
        }
        return out;
    }

    node_lookup
        .values()
        .filter(|n| exclude_id != Some(n.node.id.as_str()))
        .filter(|n| is_rect_intersecting(internal_node_to_rect(n), area, partially))
        .map(|n| n.node.id.clone())
        .collect()
}

/// Computes the exact subset of deletable nodes and edges, cascading child subflows and connected edges.
#[must_use]
pub fn get_elements_to_remove(
    nodes_to_remove: &[String],
    edges_to_remove: &[String],
    nodes: &[Node],
    edges: &[Edge],
) -> (Vec<Node>, Vec<Edge>) {
    let target_node_ids: FxHashSet<&str> = nodes_to_remove.iter().map(String::as_str).collect();
    let mut matching_node_ids: IndexSet<&str> = IndexSet::new();
    let mut children: FxHashMap<&str, Vec<&str>> = FxHashMap::default();

    for node in nodes {
        if node.deletable == Some(false) {
            continue;
        }
        if target_node_ids.contains(node.id.as_str()) {
            matching_node_ids.insert(node.id.as_str());
        }
        if let Some(parent_id) = node.parent_id.as_deref() {
            children
                .entry(parent_id)
                .or_default()
                .push(node.id.as_str());
        }
    }

    let mut queue: VecDeque<&str> = matching_node_ids.iter().copied().collect();
    while let Some(parent_id) = queue.pop_front() {
        if let Some(child_ids) = children.get(parent_id) {
            for &child_id in child_ids {
                if matching_node_ids.insert(child_id) {
                    queue.push_back(child_id);
                }
            }
        }
    }

    let target_edge_ids: FxHashSet<&str> = edges_to_remove.iter().map(String::as_str).collect();
    let mut matching_edges: IndexMap<&str, Edge> = IndexMap::new();

    for edge in edges {
        if edge.deletable != Some(false)
            && (matching_node_ids.contains(edge.source.as_str())
                || matching_node_ids.contains(edge.target.as_str()))
        {
            matching_edges.insert(edge.id.as_str(), edge.clone());
        }
    }

    for edge in edges {
        if edge.deletable != Some(false)
            && target_edge_ids.contains(edge.id.as_str())
            && !matching_edges.contains_key(edge.id.as_str())
        {
            matching_edges.insert(edge.id.as_str(), edge.clone());
        }
    }

    let matching_nodes: Vec<Node> = nodes
        .iter()
        .filter(|n| matching_node_ids.contains(n.id.as_str()))
        .cloned()
        .collect();

    (matching_nodes, matching_edges.into_values().collect())
}

/// Resolves the effective absolute coordinate extent for a node.
#[must_use]
pub fn get_node_extent(
    extent: Option<NodeExtent>,
    parent_id: Option<&str>,
    expand_parent: bool,
    node_lookup: &IndexMap<String, InternalNode>,
    global_extent: Option<CoordinateExtent>,
) -> (Option<CoordinateExtent>, Option<Diagnostic>) {
    let parent_node = parent_id.and_then(|pid| node_lookup.get(pid));
    let parent_pos =
        parent_node.map_or(XYPosition::new(0.0, 0.0), |p| p.internals.position_absolute);

    match extent {
        Some(NodeExtent::Parent) => {
            if expand_parent {
                return (None, None);
            }
            let Some(parent) = parent_node else {
                return (
                    None,
                    Some(Diagnostic::new("005", error_messages::error005())),
                );
            };
            let dims = parent.dimensions();
            if dims.width != 0.0 && dims.height != 0.0 {
                (
                    Some([
                        [parent_pos.x, parent_pos.y],
                        [parent_pos.x + dims.width, parent_pos.y + dims.height],
                    ]),
                    None,
                )
            } else {
                (None, None)
            }
        }
        Some(NodeExtent::Coordinate(ext)) => {
            if parent_node.is_some() {
                (
                    Some([
                        [ext[0][0] + parent_pos.x, ext[0][1] + parent_pos.y],
                        [ext[1][0] + parent_pos.x, ext[1][1] + parent_pos.y],
                    ]),
                    None,
                )
            } else {
                (Some(ext), None)
            }
        }
        None => (global_extent, None),
    }
}

/// Computes the next relative and absolute positions for `node_id` given desired absolute `next_position`.
#[must_use]
pub fn calculate_node_position(
    node_id: &str,
    next_position: XYPosition,
    node_lookup: &IndexMap<String, InternalNode>,
    node_origin: NodeOrigin,
    global_extent: Option<CoordinateExtent>,
) -> Option<(XYPosition, XYPosition, Option<Diagnostic>)> {
    let node = node_lookup.get(node_id)?;
    let parent_pos = node
        .node
        .parent_id
        .as_deref()
        .and_then(|pid| node_lookup.get(pid))
        .map_or(XYPosition::new(0.0, 0.0), |p| p.internals.position_absolute);

    let origin = node.node.origin.unwrap_or(node_origin);
    let (extent, mut diag) = get_node_extent(
        node.node.extent,
        node.node.parent_id.as_deref(),
        node.node.expand_parent.unwrap_or(false),
        node_lookup,
        global_extent,
    );

    let dims = crate::types::Dimensions {
        width: node.measured.width.unwrap_or(0.0),
        height: node.measured.height.unwrap_or(0.0),
    };

    let position_absolute = match extent {
        Some(ext) => clamp_position(next_position, ext, dims),
        None => next_position,
    };

    if diag.is_none() && (node.measured.width.is_none() || node.measured.height.is_none()) {
        diag = Some(Diagnostic::new("015", error_messages::error015()));
    }

    let position = XYPosition {
        x: position_absolute.x - parent_pos.x + dims.width * origin[0],
        y: position_absolute.y - parent_pos.y + dims.height * origin[1],
    };

    Some((position, position_absolute, diag))
}

/// Computes the new `(x, y)` relative position when reparenting `node_id` to `new_parent_id`.
#[must_use]
pub fn change_parent_node(
    node_id: &str,
    node_lookup: &IndexMap<String, InternalNode>,
    new_parent_id: Option<&str>,
    node_origin: NodeOrigin,
) -> Option<(String, Option<String>, XYPosition)> {
    let node = node_lookup.get(node_id)?;
    if new_parent_id == Some(node_id) {
        return None;
    }

    let child_pos = node.internals.position_absolute;
    let child_origin = node.node.origin.unwrap_or(node_origin);
    let child_dims = get_node_dimensions(&node.node);
    let ox = child_origin[0] * child_dims.width;
    let oy = child_origin[1] * child_dims.height;

    match new_parent_id {
        None => Some((
            node_id.to_string(),
            None,
            XYPosition::new(child_pos.x + ox, child_pos.y + oy),
        )),
        Some(pid) => {
            let parent = node_lookup.get(pid)?;
            let parent_pos = parent.internals.position_absolute;
            Some((
                node_id.to_string(),
                Some(pid.to_string()),
                XYPosition::new(
                    child_pos.x + ox - parent_pos.x,
                    child_pos.y + oy - parent_pos.y,
                ),
            ))
        }
    }
}
