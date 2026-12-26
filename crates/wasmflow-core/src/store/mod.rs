//! Stateful graph store combining node/edge lookups, spatial indexing, and fit-view calculations.

pub mod adopt;
pub mod connections;

pub use adopt::*;
pub use connections::*;

use crate::edges::{
    get_bezier_path, get_edge_position, get_elevated_edge_z_index, get_simple_bezier_path,
    get_smooth_step_path, get_step_path, get_straight_path, is_edge_visible, SmoothStepParams,
};
use crate::geometry::{
    box_to_rect, get_bounds_of_boxes, get_viewport_for_bounds, internal_node_to_box,
    internal_node_to_rect, snap_position,
};
use crate::graph::{get_internal_nodes_bounds, get_nodes_inside, SpatialGrid};
use crate::types::{
    Box2D, ComputedEdgeGeometry, ConnectionMode, CoordinateExtent, Dimensions, Edge, InternalNode,
    MeasuredDimensions, Node, NodeChange, NodeExtent, NodeHandleBounds, NodeOrigin, Padding,
    Position, Rect, SnapGrid, Transform, Viewport, XYPosition, ZIndexMode, INFINITE_EXTENT,
};
use indexmap::{IndexMap, IndexSet};
use rustc_hash::{FxHashMap, FxHashSet};
use serde::{Deserialize, Serialize};

/// Configuration flags stored on [`FlowStore`].
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(default, rename_all = "camelCase")]
pub struct FlowOptions {
    /// Global node anchor origin.
    pub node_origin: NodeOrigin,
    /// Global coordinate extent for nodes.
    pub node_extent: CoordinateExtent,
    /// Viewport pan extent.
    pub translate_extent: CoordinateExtent,
    /// Minimum zoom scale.
    pub min_zoom: f64,
    /// Maximum zoom scale.
    pub max_zoom: f64,
    /// Elevate selected nodes in z-index.
    pub elevate_nodes_on_select: bool,
    /// Elevate selected edges in z-index.
    pub elevate_edges_on_select: bool,
    /// Z-index calculation strategy.
    pub z_index_mode: ZIndexMode,
    /// Connection validation mode.
    pub connection_mode: ConnectionMode,
    /// Whether dragging snaps to [`Self::snap_grid`].
    pub snap_to_grid: bool,
    /// Grid spacing for snapping.
    pub snap_grid: SnapGrid,
    /// Whether nodes are draggable by default.
    pub nodes_draggable: bool,
    /// Whether only nodes/edges overlapping the viewport are rendered.
    pub only_render_visible_elements: bool,
    /// Auto-pan speed in pixels per frame.
    pub auto_pan_speed: f64,
    /// Whether dragging nodes triggers edge auto-pan.
    pub auto_pan_on_node_drag: bool,
    /// Whether connecting handles triggers edge auto-pan.
    pub auto_pan_on_connect: bool,
    /// Pixel movement threshold before a node drag starts.
    pub node_drag_threshold: f64,
    /// Pixel radius around a handle for proximity connections.
    pub connection_radius: f64,
    /// Default edge type when `edge.type` is unset.
    pub default_edge_type: Option<String>,
}

impl Default for FlowOptions {
    fn default() -> Self {
        Self {
            node_origin: [0.0, 0.0],
            node_extent: INFINITE_EXTENT,
            translate_extent: INFINITE_EXTENT,
            min_zoom: 0.5,
            max_zoom: 2.0,
            elevate_nodes_on_select: true,
            elevate_edges_on_select: false,
            z_index_mode: ZIndexMode::Basic,
            connection_mode: ConnectionMode::Strict,
            snap_to_grid: false,
            snap_grid: [15.0, 15.0],
            nodes_draggable: true,
            only_render_visible_elements: false,
            auto_pan_speed: 15.0,
            auto_pan_on_node_drag: true,
            auto_pan_on_connect: true,
            node_drag_threshold: 1.0,
            connection_radius: 20.0,
            default_edge_type: None,
        }
    }
}

/// Optional parameters for `fitView`.
#[derive(Debug, Clone, Default, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct FitViewOptions {
    /// Padding around fitted bounds.
    pub padding: Option<Padding>,
    /// Include hidden nodes using their declared sizes.
    #[serde(default)]
    pub include_hidden_nodes: bool,
    /// Override minimum zoom.
    pub min_zoom: Option<f64>,
    /// Override maximum zoom.
    pub max_zoom: Option<f64>,
    /// Restrict fitting to a subset of node IDs.
    pub node_ids: Option<Vec<String>>,
}

/// Core stateful store owned by `WasmFlowEngine`.
#[derive(Debug, Clone)]
pub struct FlowStore {
    /// Ordered internal node lookup.
    pub node_lookup: IndexMap<String, InternalNode>,
    /// Parent ID to child IDs map.
    pub parent_lookup: FxHashMap<String, IndexSet<String>>,
    /// Ordered edge lookup.
    pub edge_lookup: IndexMap<String, Edge>,
    /// Multi-key connection index.
    pub connection_lookup: ConnectionLookup,
    /// Uniform-grid spatial index over internal nodes.
    pub spatial_grid: SpatialGrid,
    /// Uniform-grid spatial index over edge bounding rectangles (512px cells).
    pub edge_spatial_grid: SpatialGrid,
    /// Edges spanning more than 32 cells in `edge_spatial_grid` (checked directly during culling).
    pub large_edge_ids: Vec<String>,
    edge_grid_built: bool,
    cached_visible_nodes_bounds: Option<Rect>,
    /// Store configuration options.
    pub options: FlowOptions,
    /// Whether all non-hidden nodes have measured dimensions.
    pub nodes_initialized: bool,
    /// Whether at least one node is currently selected.
    pub has_selected_nodes: bool,
}

impl Default for FlowStore {
    fn default() -> Self {
        Self {
            node_lookup: IndexMap::new(),
            parent_lookup: FxHashMap::default(),
            edge_lookup: IndexMap::new(),
            connection_lookup: ConnectionLookup::default(),
            spatial_grid: SpatialGrid::default(),
            edge_spatial_grid: SpatialGrid::new(512.0),
            large_edge_ids: Vec::new(),
            edge_grid_built: false,
            cached_visible_nodes_bounds: None,
            options: FlowOptions::default(),
            nodes_initialized: false,
            has_selected_nodes: false,
        }
    }
}

fn edge_visibility_rect(source_node: &InternalNode, target_node: &InternalNode) -> Rect {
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
    box_to_rect(edge_box)
}

impl FlowStore {
    /// Creates an empty store with default options.
    #[must_use]
    pub fn new() -> Self {
        Self::default()
    }

    /// Returns cached bounding box of all non-hidden nodes, or `None` when not computed or empty.
    #[must_use]
    pub const fn visible_nodes_bounds(&self) -> Option<Rect> {
        self.cached_visible_nodes_bounds
    }

    /// Replaces the node list, resolves subflows, and rebuilds the spatial index.
    pub fn set_nodes(&mut self, nodes: &[Node]) -> AdoptResult {
        let res = adopt_user_nodes(
            nodes,
            &mut self.node_lookup,
            &mut self.parent_lookup,
            AdoptOptions {
                node_origin: self.options.node_origin,
                node_extent: self.options.node_extent,
                elevate_nodes_on_select: self.options.elevate_nodes_on_select,
                z_index_mode: self.options.z_index_mode,
            },
        );
        self.nodes_initialized = res.nodes_initialized;
        self.has_selected_nodes = res.has_selected_nodes;
        self.rebuild_spatial_grid();
        if !self.edge_lookup.is_empty() {
            self.rebuild_edge_spatial_grid();
        }
        res
    }

    /// Replaces the edge list, updates `connection_lookup`, and rebuilds the edge spatial grid.
    pub fn set_edges(&mut self, edges: &[Edge]) {
        update_connection_lookup(&mut self.connection_lookup, &mut self.edge_lookup, edges);
        self.rebuild_edge_spatial_grid();
    }

    /// Rebuilds the node spatial grid and caches visible node bounds in a single pass.
    pub fn rebuild_spatial_grid(&mut self) {
        self.spatial_grid.clear();
        self.spatial_grid.set_track_always_include(true);
        let mut bounds = Box2D::empty();
        let mut has_visible = false;
        for (id, node) in &self.node_lookup {
            let always = node.internals.handle_bounds.is_none() || node.is_dragging();
            self.spatial_grid
                .upsert_with_flags(id, internal_node_to_rect(node), always);
            if !node.is_hidden() {
                bounds = get_bounds_of_boxes(bounds, internal_node_to_box(node));
                has_visible = true;
            }
        }
        self.cached_visible_nodes_bounds = if has_visible {
            Some(box_to_rect(bounds))
        } else {
            None
        };
    }

    /// Rebuilds the edge spatial grid and long-edge overflow list for O(K) viewport edge culling.
    pub fn rebuild_edge_spatial_grid(&mut self) {
        self.edge_spatial_grid.clear();
        self.large_edge_ids.clear();
        for (id, edge) in &self.edge_lookup {
            if edge.hidden.unwrap_or(false) {
                continue;
            }
            let (Some(src), Some(tgt)) = (
                self.node_lookup.get(&edge.source),
                self.node_lookup.get(&edge.target),
            ) else {
                continue;
            };
            if src.is_hidden() || tgt.is_hidden() {
                continue;
            }
            let rect = edge_visibility_rect(src, tgt);
            match self.edge_spatial_grid.cell_span(rect) {
                Some(span) if span <= 32 => {
                    self.edge_spatial_grid.upsert(id, rect);
                }
                _ => {
                    self.large_edge_ids.push(id.clone());
                }
            }
        }
        self.edge_grid_built = true;
    }

    fn recompute_visible_nodes_bounds(&mut self) {
        let mut bounds = Box2D::empty();
        let mut has_visible = false;
        for node in self.node_lookup.values() {
            if !node.is_hidden() {
                bounds = get_bounds_of_boxes(bounds, internal_node_to_box(node));
                has_visible = true;
            }
        }
        self.cached_visible_nodes_bounds = if has_visible {
            Some(box_to_rect(bounds))
        } else {
            None
        };
    }

    /// Updates measured dimensions and handle bounds for a single node, returning any emitted changes.
    pub fn update_node_measurement(
        &mut self,
        node_id: &str,
        dimensions: Dimensions,
        handle_bounds: Option<NodeHandleBounds>,
        force: bool,
    ) -> Vec<NodeChange> {
        let mut changes = Vec::new();
        let mut expand_child = None;
        let mut changed = false;

        if let Some(node) = self.node_lookup.get_mut(node_id) {
            if node.is_hidden() {
                node.internals.handle_bounds = None;
                return changes;
            }

            let dim_changed = node.measured.width != Some(dimensions.width)
                || node.measured.height != Some(dimensions.height);
            let do_update = dimensions.width > 0.0
                && dimensions.height > 0.0
                && (dim_changed || node.internals.handle_bounds.is_none() || force);

            if do_update {
                node.measured = MeasuredDimensions {
                    width: Some(dimensions.width),
                    height: Some(dimensions.height),
                };
                node.node.measured = Some(node.measured);
                if let Some(hb) = handle_bounds {
                    node.internals.handle_bounds = Some(hb);
                }
                if node.node.parent_id.is_none() {
                    let extent = match node.node.extent {
                        Some(NodeExtent::Coordinate(ext)) => ext,
                        _ => self.options.node_extent,
                    };
                    let origin = node.node.origin.unwrap_or(self.options.node_origin);
                    let pos = XYPosition::new(
                        node.node.position.x - dimensions.width * origin[0],
                        node.node.position.y - dimensions.height * origin[1],
                    );
                    node.internals.position_absolute =
                        crate::geometry::clamp_position(pos, extent, dimensions);
                }
                let always = node.internals.handle_bounds.is_none() || node.is_dragging();
                self.spatial_grid
                    .upsert_with_flags(node_id, internal_node_to_rect(node), always);
                changed = true;

                if dim_changed {
                    changes.push(NodeChange::dimensions(node_id, dimensions));
                    if node.node.expand_parent.unwrap_or(false) {
                        if let Some(parent_id) = node.node.parent_id.clone() {
                            expand_child = Some(ParentExpandChild {
                                id: node_id.to_string(),
                                parent_id,
                                rect: internal_node_to_rect(node),
                            });
                        }
                    }
                }
            }
        }

        if changed {
            let adopt_opts = AdoptOptions {
                node_origin: self.options.node_origin,
                node_extent: self.options.node_extent,
                elevate_nodes_on_select: self.options.elevate_nodes_on_select,
                z_index_mode: self.options.z_index_mode,
            };
            let selected_z = if self.options.elevate_nodes_on_select
                && self.options.z_index_mode != ZIndexMode::Manual
            {
                SELECTED_NODE_Z
            } else {
                0.0
            };
            let mut updated = IndexSet::new();
            let parent_children: Vec<(String, Vec<String>)> = self
                .parent_lookup
                .iter()
                .map(|(p, cs)| (p.clone(), cs.iter().cloned().collect()))
                .collect();
            for (pid, child_ids) in parent_children {
                for cid in child_ids {
                    update_child_node(
                        &cid,
                        &pid,
                        &mut self.node_lookup,
                        &mut self.parent_lookup,
                        adopt_opts,
                        selected_z,
                        None,
                        &mut updated,
                    );
                    if let Some(child_node) = self.node_lookup.get(&cid) {
                        let always = child_node.internals.handle_bounds.is_none()
                            || child_node.is_dragging();
                        self.spatial_grid.upsert_with_flags(
                            &cid,
                            internal_node_to_rect(child_node),
                            always,
                        );
                    }
                }
            }
            self.recompute_initialized();
            self.recompute_visible_nodes_bounds();
            if !self.edge_lookup.is_empty() {
                self.rebuild_edge_spatial_grid();
            }
        }

        if let Some(child) = expand_child {
            changes.extend(handle_expand_parent(
                &[child],
                &self.node_lookup,
                &self.parent_lookup,
                self.options.node_origin,
            ));
        }

        changes
    }

    fn recompute_initialized(&mut self) {
        self.nodes_initialized = !self.node_lookup.is_empty()
            && self.node_lookup.values().all(|n| {
                n.is_hidden() || (n.measured.width.is_some() && n.measured.height.is_some())
            });
    }

    /// Returns visible node IDs for the given viewport rect and transform.
    #[must_use]
    pub fn visible_node_ids(
        &self,
        viewport_size: Dimensions,
        transform: Transform,
        only_render_visible: bool,
    ) -> Vec<String> {
        if !only_render_visible {
            return self
                .node_lookup
                .values()
                .filter(|n| !n.is_hidden())
                .map(|n| n.node.id.clone())
                .collect();
        }
        get_nodes_inside(
            &self.node_lookup,
            Rect::new(0.0, 0.0, viewport_size.width, viewport_size.height),
            transform,
            true,
            false,
            Some(&self.spatial_grid),
        )
    }

    /// Returns visible edge IDs for the given viewport size and transform.
    #[must_use]
    pub fn visible_edge_ids(
        &self,
        viewport_size: Dimensions,
        transform: Transform,
        only_render_visible: bool,
    ) -> Vec<String> {
        if only_render_visible && self.edge_grid_built {
            let view_rect = Rect::new(
                -transform[0] / transform[2],
                -transform[1] / transform[2],
                viewport_size.width / transform[2],
                viewport_size.height / transform[2],
            );
            let mut matched: Vec<(usize, &str)> = Vec::new();
            for id in self
                .edge_spatial_grid
                .query_rect_refs(&view_rect)
                .into_iter()
                .chain(self.large_edge_ids.iter().map(String::as_str))
            {
                let Some((idx, _, edge)) = self.edge_lookup.get_full(id) else {
                    continue;
                };
                if edge.hidden.unwrap_or(false) {
                    continue;
                }
                let (Some(src), Some(tgt)) = (
                    self.node_lookup.get(&edge.source),
                    self.node_lookup.get(&edge.target),
                ) else {
                    continue;
                };
                if src.is_hidden() || tgt.is_hidden() {
                    continue;
                }
                if is_edge_visible(
                    src,
                    tgt,
                    viewport_size.width,
                    viewport_size.height,
                    transform,
                ) {
                    matched.push((idx, edge.id.as_str()));
                }
            }
            matched.sort_unstable_by_key(|(idx, _)| *idx);
            matched.dedup_by_key(|(idx, _)| *idx);
            return matched.into_iter().map(|(_, id)| id.to_string()).collect();
        }

        self.edge_lookup
            .values()
            .filter(|edge| {
                if edge.hidden.unwrap_or(false) {
                    return false;
                }
                let (Some(src), Some(tgt)) = (
                    self.node_lookup.get(&edge.source),
                    self.node_lookup.get(&edge.target),
                ) else {
                    return false;
                };
                if src.is_hidden() || tgt.is_hidden() {
                    return false;
                }
                if !only_render_visible {
                    return true;
                }
                is_edge_visible(
                    src,
                    tgt,
                    viewport_size.width,
                    viewport_size.height,
                    transform,
                )
            })
            .map(|e| e.id.clone())
            .collect()
    }

    /// Batch-computes handle positions, SVG paths, and z-indices for all visible edges.
    #[must_use]
    pub fn compute_visible_edge_geometries(
        &self,
        viewport_size: Dimensions,
        transform: Transform,
        only_render_visible: bool,
    ) -> Vec<ComputedEdgeGeometry> {
        let mut out = Vec::new();
        let candidate_edges: Vec<&Edge> = if only_render_visible && self.edge_grid_built {
            let view_rect = Rect::new(
                -transform[0] / transform[2],
                -transform[1] / transform[2],
                viewport_size.width / transform[2],
                viewport_size.height / transform[2],
            );
            let mut matched: Vec<(usize, &Edge)> = Vec::new();
            for id in self
                .edge_spatial_grid
                .query_rect_refs(&view_rect)
                .into_iter()
                .chain(self.large_edge_ids.iter().map(String::as_str))
            {
                if let Some((idx, _, edge)) = self.edge_lookup.get_full(id) {
                    matched.push((idx, edge));
                }
            }
            matched.sort_unstable_by_key(|(idx, _)| *idx);
            matched.dedup_by_key(|(idx, _)| *idx);
            matched.into_iter().map(|(_, edge)| edge).collect()
        } else {
            self.edge_lookup.values().collect()
        };

        for edge in candidate_edges {
            if edge.hidden.unwrap_or(false) {
                continue;
            }
            let (Some(src), Some(tgt)) = (
                self.node_lookup.get(&edge.source),
                self.node_lookup.get(&edge.target),
            ) else {
                continue;
            };
            if src.is_hidden() || tgt.is_hidden() {
                continue;
            }
            if only_render_visible
                && !is_edge_visible(
                    src,
                    tgt,
                    viewport_size.width,
                    viewport_size.height,
                    transform,
                )
            {
                continue;
            }
            let (Some(pos), _) = get_edge_position(
                &edge.id,
                src,
                edge.source_handle.as_deref(),
                tgt,
                edge.target_handle.as_deref(),
                self.options.connection_mode,
            ) else {
                continue;
            };

            let edge_type = edge
                .edge_type
                .as_deref()
                .or(self.options.default_edge_type.as_deref())
                .unwrap_or("default");

            let path = match edge_type {
                "straight" => {
                    get_straight_path(pos.source_x, pos.source_y, pos.target_x, pos.target_y)
                }
                "step" => {
                    let offset = edge
                        .path_options
                        .as_ref()
                        .and_then(|o| o.get("offset"))
                        .and_then(serde_json::Value::as_f64)
                        .unwrap_or(20.0);
                    get_step_path(
                        pos.source_x,
                        pos.source_y,
                        pos.source_position,
                        pos.target_x,
                        pos.target_y,
                        pos.target_position,
                        offset,
                    )
                }
                "smoothstep" => {
                    let po = edge.path_options.as_ref();
                    get_smooth_step_path(SmoothStepParams {
                        source_x: pos.source_x,
                        source_y: pos.source_y,
                        source_position: pos.source_position,
                        target_x: pos.target_x,
                        target_y: pos.target_y,
                        target_position: pos.target_position,
                        border_radius: po
                            .and_then(|o| o.get("borderRadius"))
                            .and_then(serde_json::Value::as_f64)
                            .unwrap_or(5.0),
                        offset: po
                            .and_then(|o| o.get("offset"))
                            .and_then(serde_json::Value::as_f64)
                            .unwrap_or(20.0),
                        step_position: po
                            .and_then(|o| o.get("stepPosition"))
                            .and_then(serde_json::Value::as_f64)
                            .unwrap_or(0.5),
                        center_x: None,
                        center_y: None,
                    })
                }
                "simplebezier" => get_simple_bezier_path(
                    pos.source_x,
                    pos.source_y,
                    pos.source_position,
                    pos.target_x,
                    pos.target_y,
                    pos.target_position,
                ),
                _ => {
                    let curvature = edge
                        .path_options
                        .as_ref()
                        .and_then(|o| o.get("curvature"))
                        .and_then(serde_json::Value::as_f64)
                        .unwrap_or(0.25);
                    get_bezier_path(
                        pos.source_x,
                        pos.source_y,
                        pos.source_position,
                        pos.target_x,
                        pos.target_y,
                        pos.target_position,
                        curvature,
                    )
                }
            };

            let z_index = get_elevated_edge_z_index(
                src,
                tgt,
                edge.selected.unwrap_or(false),
                edge.z_index.unwrap_or(0.0),
                self.options.elevate_edges_on_select,
                self.options.z_index_mode,
            );

            out.push(ComputedEdgeGeometry {
                id: edge.id.clone(),
                position: pos,
                path,
                z_index,
            });
        }
        out
    }

    /// Computes a target viewport fitting nodes matching `options`.
    #[must_use]
    pub fn compute_fit_view_viewport(
        &self,
        viewport_size: Dimensions,
        options: &FitViewOptions,
    ) -> Option<Viewport> {
        if self.node_lookup.is_empty() || viewport_size.width <= 0.0 || viewport_size.height <= 0.0
        {
            return None;
        }
        let subset: Option<FxHashSet<&str>> = options
            .node_ids
            .as_ref()
            .map(|ids| ids.iter().map(String::as_str).collect());

        let bounds = get_internal_nodes_bounds(&self.node_lookup, |n| {
            let matches_id = subset
                .as_ref()
                .is_none_or(|set| set.contains(n.node.id.as_str()));
            if !matches_id {
                return false;
            }
            if options.include_hidden_nodes {
                let d = n.dimensions();
                d.width > 0.0 && d.height > 0.0
            } else {
                !n.is_hidden()
                    && n.measured.width.is_some_and(|w| w > 0.0)
                    && n.measured.height.is_some_and(|h| h > 0.0)
            }
        });

        if bounds.width <= 0.0 || bounds.height <= 0.0 {
            return None;
        }

        let padding = options.padding.clone().unwrap_or_default();
        Some(get_viewport_for_bounds(
            bounds,
            viewport_size.width,
            viewport_size.height,
            options.min_zoom.unwrap_or(self.options.min_zoom),
            options.max_zoom.unwrap_or(self.options.max_zoom),
            &padding,
        ))
    }

    /// Computes a viewport centered on flow coordinate `(x, y)` at optional `zoom`.
    #[must_use]
    pub fn compute_set_center_viewport(
        &self,
        x: f64,
        y: f64,
        zoom: f64,
        viewport_size: Dimensions,
    ) -> Viewport {
        let clamped_zoom =
            crate::geometry::clamp(zoom, self.options.min_zoom, self.options.max_zoom);
        Viewport {
            x: viewport_size.width / 2.0 - x * clamped_zoom,
            y: viewport_size.height / 2.0 - y * clamped_zoom,
            zoom: clamped_zoom,
        }
    }

    /// Computes position changes to nudge all selected draggable nodes by `(dx, dy)` in flow units.
    #[must_use]
    pub fn move_selected_nodes(&self, dx: f64, dy: f64) -> Vec<NodeChange> {
        let mut changes = Vec::new();
        for node in self.node_lookup.values() {
            if !node.is_selected() {
                continue;
            }
            let draggable = node.node.draggable.unwrap_or(self.options.nodes_draggable);
            if !draggable {
                continue;
            }
            // Skip child if an ancestor is also selected so it doesn't double-move.
            if crate::interaction::drag::is_parent_selected(&node.node, &self.node_lookup) {
                continue;
            }
            let mut next = XYPosition::new(
                node.internals.position_absolute.x + dx,
                node.internals.position_absolute.y + dy,
            );
            if self.options.snap_to_grid {
                next = snap_position(next, self.options.snap_grid);
            }
            if let Some((pos, _, _)) = crate::graph::calculate_node_position(
                &node.node.id,
                next,
                &self.node_lookup,
                self.options.node_origin,
                Some(self.options.node_extent),
            ) {
                changes.push(NodeChange::position(&node.node.id, pos));
            }
        }
        changes
    }

    /// Returns a node handle position helper for tests/queries.
    #[must_use]
    pub fn get_node_handle_side(&self, node_id: &str, is_source: bool) -> Position {
        self.node_lookup.get(node_id).map_or(
            if is_source {
                Position::Bottom
            } else {
                Position::Top
            },
            |n| {
                if is_source {
                    n.node.source_position.unwrap_or(Position::Bottom)
                } else {
                    n.node.target_position.unwrap_or(Position::Top)
                }
            },
        )
    }
}
