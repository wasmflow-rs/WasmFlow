//! Node adoption, subflow topological resolution, z-indexing, and parent auto-expansion.

use crate::geometry::{
    clamp_position, clamp_position_to_parent, get_bounds_of_rects, get_node_dimensions,
    get_node_position_with_origin, internal_node_to_rect,
};
use crate::types::{
    CoordinateExtent, Dimensions, HandleBounds, HandleType, InternalNode, Node, NodeChange,
    NodeExtent, NodeHandleBounds, NodeInternals, NodeOrigin, Rect, SetAttributes, XYPosition,
    ZIndexMode,
};
use indexmap::{IndexMap, IndexSet};
use rustc_hash::{FxHashMap, FxHashSet};

/// Z-index boost applied to selected nodes in `basic` and `auto` z-index modes.
pub const SELECTED_NODE_Z: f64 = 1000.0;
/// Per-root-subflow z-index increment applied in `auto` z-index mode.
pub const ROOT_PARENT_Z_INCREMENT: i64 = 10;

/// Input descriptor for expanding a parent node to enclose a child rectangle.
#[derive(Debug, Clone)]
pub struct ParentExpandChild {
    /// Child node ID.
    pub id: String,
    /// Parent node ID.
    pub parent_id: String,
    /// Desired child bounding rectangle in absolute flow coordinates.
    pub rect: Rect,
}

/// Options controlling [`adopt_user_nodes`].
#[derive(Debug, Clone, Copy)]
pub struct AdoptOptions {
    /// Default node origin.
    pub node_origin: NodeOrigin,
    /// Global node coordinate extent.
    pub node_extent: CoordinateExtent,
    /// Whether selected nodes are elevated in z-index.
    pub elevate_nodes_on_select: bool,
    /// Z-index mode (`auto`, `basic`, or `manual`).
    pub z_index_mode: ZIndexMode,
}

/// Summary returned by [`adopt_user_nodes`].
#[derive(Debug, Clone, Default)]
pub struct AdoptResult {
    /// `true` if all non-hidden nodes have measured width and height.
    pub nodes_initialized: bool,
    /// `true` if at least one node is selected.
    pub has_selected_nodes: bool,
    /// IDs of nodes created, modified, or removed during adoption.
    pub updated_nodes: IndexSet<String>,
}

/// Returns `true` when `z_index_mode` is [`ZIndexMode::Manual`].
#[must_use]
pub const fn is_manual_z_index_mode(z_index_mode: ZIndexMode) -> bool {
    matches!(z_index_mode, ZIndexMode::Manual)
}

/// Recomputes `position_absolute` for all nodes in `node_lookup` respecting subflows and extents.
pub fn update_absolute_positions(
    node_lookup: &mut IndexMap<String, InternalNode>,
    parent_lookup: &mut FxHashMap<String, IndexSet<String>>,
    options: AdoptOptions,
) {
    let selected_node_z =
        if options.elevate_nodes_on_select && !is_manual_z_index_mode(options.z_index_mode) {
            SELECTED_NODE_Z
        } else {
            0.0
        };
    let entries: Vec<(String, Option<String>)> = node_lookup
        .iter()
        .map(|(id, n)| (id.clone(), n.node.parent_id.clone()))
        .collect();
    let mut updated = IndexSet::new();
    for (id, parent_id) in entries {
        if let Some(pid) = parent_id {
            update_child_node(
                &id,
                &pid,
                node_lookup,
                parent_lookup,
                options,
                selected_node_z,
                None,
                &mut updated,
            );
        } else if let Some(node) = node_lookup.get_mut(&id) {
            node.internals.position_absolute =
                get_root_position_absolute(&node.node, options.node_origin, options.node_extent);
        }
    }
}

fn calculate_z(node: &Node, selected_node_z: f64, z_index_mode: ZIndexMode) -> f64 {
    let z = node.z_index.filter(|v| v.is_finite()).unwrap_or(0.0);
    if z_index_mode == ZIndexMode::Manual {
        z
    } else if node.selected.unwrap_or(false) {
        z + selected_node_z
    } else {
        z
    }
}

fn get_root_position_absolute(
    node: &Node,
    node_origin: NodeOrigin,
    node_extent: CoordinateExtent,
) -> XYPosition {
    let pos_with_origin = get_node_position_with_origin(node, node_origin);
    let extent = match node.extent {
        Some(NodeExtent::Coordinate(ext)) => ext,
        _ => node_extent,
    };
    clamp_position(pos_with_origin, extent, get_node_dimensions(node))
}

fn parse_handles(node: &Node, prev: Option<&InternalNode>) -> Option<NodeHandleBounds> {
    let Some(handles) = &node.handles else {
        return node
            .measured
            .and_then(|_| prev.and_then(|p| p.internals.handle_bounds.clone()));
    };

    let mut source = Vec::new();
    let mut target = Vec::new();
    for h in handles {
        let bounds = HandleBounds {
            id: h.id.clone(),
            node_id: node.id.clone(),
            x: h.x,
            y: h.y,
            position: h.position,
            handle_type: h.handle_type,
            width: h.width.unwrap_or(1.0),
            height: h.height.unwrap_or(1.0),
        };
        match h.handle_type {
            HandleType::Source => source.push(bounds),
            HandleType::Target => target.push(bounds),
        }
    }
    Some(NodeHandleBounds {
        source: Some(source),
        target: Some(target),
    })
}

/// Adopts user nodes into `node_lookup` and `parent_lookup`, resolving subflows in any order.
pub fn adopt_user_nodes(
    nodes: &[Node],
    node_lookup: &mut IndexMap<String, InternalNode>,
    parent_lookup: &mut FxHashMap<String, IndexSet<String>>,
    options: AdoptOptions,
) -> AdoptResult {
    let prev_lookup = std::mem::take(node_lookup);
    parent_lookup.clear();

    let selected_node_z =
        if options.elevate_nodes_on_select && options.z_index_mode != ZIndexMode::Manual {
            SELECTED_NODE_Z
        } else {
            0.0
        };
    let has_subflows = nodes.iter().any(|n| n.parent_id.is_some());

    let mut nodes_initialized = !nodes.is_empty();
    let mut has_selected_nodes = false;
    let mut updated_nodes = IndexSet::new();
    let mut root_parent_index: i64 = 0;
    let mut processed: FxHashSet<String> = FxHashSet::default();
    let mut deferred: FxHashMap<String, Vec<String>> = FxHashMap::default();

    for user_node in nodes {
        let prev = prev_lookup.get(&user_node.id);
        let unchanged = prev.is_some_and(|p| p.node == *user_node);

        let internal_node = if unchanged {
            let mut existing = prev_lookup
                .get(&user_node.id)
                .cloned()
                .unwrap_or_else(|| build_internal_node(user_node, None, options, selected_node_z));
            // Keep measured synced if prev had measurements from ResizeObserver while user_node omitted them
            if user_node.measured.is_some() {
                existing.measured = user_node.measured.unwrap_or_default();
            }
            existing.internals.root_parent_index = None;
            existing.internals.z = calculate_z(user_node, selected_node_z, options.z_index_mode);
            existing.internals.position_absolute = get_root_position_absolute(
                &existing.node,
                options.node_origin,
                options.node_extent,
            );
            existing
        } else {
            updated_nodes.insert(user_node.id.clone());
            build_internal_node(user_node, prev, options, selected_node_z)
        };

        if !internal_node.is_hidden()
            && (internal_node.measured.width.is_none() || internal_node.measured.height.is_none())
        {
            nodes_initialized = false;
        }
        has_selected_nodes |= user_node.selected.unwrap_or(false);

        let id = internal_node.node.id.clone();
        node_lookup.insert(id.clone(), internal_node);

        if has_subflows {
            resolve_subflow_node(
                &id,
                node_lookup,
                parent_lookup,
                options,
                selected_node_z,
                &mut root_parent_index,
                &mut processed,
                &mut deferred,
                &mut updated_nodes,
            );
        }
    }

    for prev_id in prev_lookup.keys() {
        if !node_lookup.contains_key(prev_id) {
            updated_nodes.insert(prev_id.clone());
        } else if let Some(node) = node_lookup.get_mut(prev_id) {
            let is_now_parent = parent_lookup.contains_key(prev_id);
            if node.internals.is_parent != is_now_parent {
                node.internals.is_parent = is_now_parent;
                updated_nodes.insert(prev_id.clone());
            }
        }
    }

    AdoptResult {
        nodes_initialized,
        has_selected_nodes,
        updated_nodes,
    }
}

fn build_internal_node(
    user_node: &Node,
    prev: Option<&InternalNode>,
    options: AdoptOptions,
    selected_node_z: f64,
) -> InternalNode {
    // Match upstream adoptUserNodes: if a changed user node omits `measured`, reset
    // `measured` and `handle_bounds` so observers re-measure the node.
    let measured = user_node.measured.unwrap_or_default();
    let handle_bounds = parse_handles(user_node, prev);

    InternalNode {
        internals: NodeInternals {
            position_absolute: get_root_position_absolute(
                user_node,
                options.node_origin,
                options.node_extent,
            ),
            z: calculate_z(user_node, selected_node_z, options.z_index_mode),
            root_parent_index: None,
            handle_bounds,
            is_parent: false,
        },
        measured,
        node: user_node.clone(),
    }
}

#[allow(clippy::too_many_arguments)]
fn resolve_subflow_node(
    node_id: &str,
    node_lookup: &mut IndexMap<String, InternalNode>,
    parent_lookup: &mut FxHashMap<String, IndexSet<String>>,
    options: AdoptOptions,
    selected_node_z: f64,
    root_parent_index: &mut i64,
    processed: &mut FxHashSet<String>,
    deferred: &mut FxHashMap<String, Vec<String>>,
    updated_nodes: &mut IndexSet<String>,
) {
    let parent_id = node_lookup
        .get(node_id)
        .and_then(|n| n.node.parent_id.clone());

    if let Some(pid) = &parent_id {
        if !processed.contains(pid) {
            deferred
                .entry(pid.clone())
                .or_default()
                .push(node_id.to_string());
            return;
        }
        update_child_node(
            node_id,
            pid,
            node_lookup,
            parent_lookup,
            options,
            selected_node_z,
            Some(root_parent_index),
            updated_nodes,
        );
    }

    processed.insert(node_id.to_string());

    if let Some(children) = deferred.remove(node_id) {
        for child_id in children {
            resolve_subflow_node(
                &child_id,
                node_lookup,
                parent_lookup,
                options,
                selected_node_z,
                root_parent_index,
                processed,
                deferred,
                updated_nodes,
            );
        }
    }
}

/// Updates absolute position and z-index of a child node relative to its parent.
#[allow(clippy::too_many_arguments)]
pub fn update_child_node(
    child_id: &str,
    parent_id: &str,
    node_lookup: &mut IndexMap<String, InternalNode>,
    parent_lookup: &mut FxHashMap<String, IndexSet<String>>,
    options: AdoptOptions,
    selected_node_z: f64,
    root_parent_index: Option<&mut i64>,
    updated_nodes: &mut IndexSet<String>,
) {
    if let Some(rpi) = root_parent_index {
        if let Some(parent) = node_lookup.get_mut(parent_id) {
            if parent.node.parent_id.is_none()
                && parent.internals.root_parent_index.is_none()
                && options.z_index_mode == ZIndexMode::Auto
            {
                *rpi += 1;
                parent.internals.root_parent_index = Some(*rpi);
                parent.internals.z += (*rpi * ROOT_PARENT_Z_INCREMENT) as f64;
            }
            if let Some(existing_idx) = parent.internals.root_parent_index {
                *rpi = existing_idx;
            }
        }
    }

    let Some(parent_snapshot) = node_lookup.get(parent_id).cloned() else {
        return;
    };
    let Some(child_snapshot) = node_lookup.get(child_id).cloned() else {
        return;
    };

    let parent_pos = parent_snapshot.internals.position_absolute;
    let child_dims = child_snapshot.dimensions();
    let origin = child_snapshot.node.origin.unwrap_or(options.node_origin);
    let pos_with_origin = XYPosition::new(
        child_snapshot.node.position.x - child_dims.width * origin[0],
        child_snapshot.node.position.y - child_dims.height * origin[1],
    );
    let clamped_local = match child_snapshot.node.extent {
        Some(NodeExtent::Coordinate(ext)) => clamp_position(pos_with_origin, ext, child_dims),
        _ => pos_with_origin,
    };

    let mut abs = clamp_position(
        XYPosition::new(
            parent_pos.x + clamped_local.x,
            parent_pos.y + clamped_local.y,
        ),
        options.node_extent,
        child_dims,
    );
    if child_snapshot.node.extent == Some(NodeExtent::Parent) {
        abs = clamp_position_to_parent(abs, child_dims, &parent_snapshot);
    }

    let child_base_z = calculate_z(&child_snapshot.node, selected_node_z, options.z_index_mode);
    let parent_z = parent_snapshot.internals.z;
    let z = if parent_z >= child_base_z {
        parent_z + 1.0
    } else {
        child_base_z
    };

    if let Some(child_mut) = node_lookup.get_mut(child_id) {
        if child_mut.internals.position_absolute != abs || child_mut.internals.z != z {
            child_mut.internals.position_absolute = abs;
            child_mut.internals.z = z;
            updated_nodes.insert(child_id.to_string());
        }
    }

    parent_lookup
        .entry(parent_id.to_string())
        .or_default()
        .insert(child_id.to_string());

    if let Some(parent_mut) = node_lookup.get_mut(parent_id) {
        if !parent_mut.internals.is_parent {
            parent_mut.internals.is_parent = true;
            updated_nodes.insert(parent_id.to_string());
        }
    }
}

/// Computes parent expansion changes from flat node and parent-child slices (for FFI/WASM callers).
#[must_use]
pub fn handle_expand_parent_from_slices(
    children: &[ParentExpandChild],
    nodes: &[InternalNode],
    parents: &[(String, Vec<String>)],
    node_origin: NodeOrigin,
) -> Vec<NodeChange> {
    let node_lookup: IndexMap<String, InternalNode> = nodes
        .iter()
        .map(|n| (n.node.id.clone(), n.clone()))
        .collect();
    let parent_lookup: FxHashMap<String, IndexSet<String>> = parents
        .iter()
        .map(|(pid, cids)| (pid.clone(), cids.iter().cloned().collect()))
        .collect();
    handle_expand_parent(children, &node_lookup, &parent_lookup, node_origin)
}

/// Computes parent position/dimension changes and compensating child shifts when children exceed parent bounds.
#[must_use]
pub fn handle_expand_parent(
    children: &[ParentExpandChild],
    node_lookup: &IndexMap<String, InternalNode>,
    parent_lookup: &FxHashMap<String, IndexSet<String>>,
    node_origin: NodeOrigin,
) -> Vec<NodeChange> {
    let mut expansions: IndexMap<&str, (Rect, &InternalNode)> = IndexMap::new();

    for child in children {
        let Some(parent) = node_lookup.get(&child.parent_id) else {
            continue;
        };
        let parent_rect = expansions
            .get(child.parent_id.as_str())
            .map_or_else(|| internal_node_to_rect(parent), |(r, _)| *r);
        let expanded = get_bounds_of_rects(parent_rect, child.rect);
        expansions.insert(child.parent_id.as_str(), (expanded, parent));
    }

    let mut changes = Vec::new();
    for (parent_id, (expanded, parent)) in expansions {
        let pos_abs = parent.internals.position_absolute;
        let dims = parent.dimensions();
        let origin = parent.node.origin.unwrap_or(node_origin);

        let x_change = if expanded.x < pos_abs.x {
            (pos_abs.x - expanded.x).abs().round()
        } else {
            0.0
        };
        let y_change = if expanded.y < pos_abs.y {
            (pos_abs.y - expanded.y).abs().round()
        } else {
            0.0
        };

        let new_width = dims.width.max(expanded.width.round());
        let new_height = dims.height.max(expanded.height.round());
        let width_change = (new_width - dims.width) * origin[0];
        let height_change = (new_height - dims.height) * origin[1];

        if x_change > 0.0 || y_change > 0.0 || width_change != 0.0 || height_change != 0.0 {
            changes.push(NodeChange::position(
                parent_id,
                XYPosition::new(
                    parent.node.position.x - x_change + width_change,
                    parent.node.position.y - y_change + height_change,
                ),
            ));

            if let Some(child_ids) = parent_lookup.get(parent_id) {
                for child_id in child_ids {
                    if !children.iter().any(|c| c.id == *child_id) {
                        if let Some(child_node) = node_lookup.get(child_id) {
                            changes.push(NodeChange::position(
                                child_id,
                                XYPosition::new(
                                    child_node.node.position.x + x_change,
                                    child_node.node.position.y + y_change,
                                ),
                            ));
                        }
                    }
                }
            }
        }

        if dims.width < expanded.width
            || dims.height < expanded.height
            || x_change != 0.0
            || y_change != 0.0
        {
            changes.push(NodeChange::Dimensions {
                id: parent_id.to_string(),
                dimensions: Some(Dimensions {
                    width: new_width
                        + if x_change != 0.0 {
                            origin[0] * x_change - width_change
                        } else {
                            0.0
                        },
                    height: new_height
                        + if y_change != 0.0 {
                            origin[1] * y_change - height_change
                        } else {
                            0.0
                        },
                }),
                resizing: None,
                set_attributes: Some(SetAttributes::All(true)),
            });
        }
    }

    changes
}
