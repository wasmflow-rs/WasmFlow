//! Stateful `WasmFlowEngine` class exported to JS/TS via `wasm-bindgen`.

use crate::{from_js, from_js_opt, to_js};
use serde::{Deserialize, Serialize};
use wasm_bindgen::prelude::*;
use wasmflow_core::{
    change_parent_node, compute_minimap_layout, compute_minimap_pan_viewport,
    compute_minimap_viewport, compute_minimap_wheel_zoom, get_closest_handle,
    get_connections_from_lookup, get_elements_to_remove, get_intersecting_node_ids,
    get_minimap_nodes, get_nodes_inside, get_viewport_for_bounds, is_rect_intersecting,
    point_to_renderer_point, renderer_point_to_point, ConnectionEngine, Dimensions, DragEngine,
    Edge, FitViewOptions, FlowOptions, FlowStore, HandleBounds, HandleType, Node, NodeHandleBounds,
    Padding, PanOnScrollMode, PanZoomEngine, Rect, ResizeBoundaries, ResizeControlDirection,
    ResizeEngine, Viewport, ViewportInterpolate, XYPosition,
};

fn strings_to_js_array(ids: Vec<String>) -> js_sys::Array {
    let arr = js_sys::Array::new_with_length(ids.len() as u32);
    for (idx, id) in ids.into_iter().enumerate() {
        arr.set(idx as u32, JsValue::from_str(&id));
    }
    arr
}

/// Performance and size telemetry returned by [`WasmFlowEngine::get_metrics`].
#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct EngineMetrics {
    /// Total adopted nodes.
    pub node_count: usize,
    /// Total adopted edges.
    pub edge_count: usize,
    /// Visible nodes in current viewport.
    pub visible_node_count: usize,
    /// Visible edges in current viewport.
    pub visible_edge_count: usize,
    /// Whether all non-hidden nodes are measured.
    pub nodes_initialized: bool,
    /// Active viewport zoom.
    pub zoom: f64,
    /// Last adopt duration in milliseconds (if available from host clock).
    pub last_adopt_ms: f64,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct AdoptSummary {
    nodes_initialized: bool,
    has_selected_nodes: bool,
    updated_nodes: Vec<String>,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct DragEndSummary {
    changed: bool,
    changes: Vec<wasmflow_core::NodeChange>,
    drag_items: Vec<wasmflow_core::NodeDragItem>,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct ConnectionUpdateSummary {
    state: wasmflow_core::ConnectionState,
    connection: Option<wasmflow_core::Connection>,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct ResizeEndSummary {
    params: wasmflow_core::ResizeParams,
    change: wasmflow_core::NodeChange,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct PanPointerMoveSummary {
    viewport: Viewport,
    just_started: bool,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct TickSummary {
    viewport: Viewport,
    done: bool,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct DeletedElementsSummary {
    nodes: Vec<Node>,
    edges: Vec<Edge>,
}

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
struct MeasurementUpdate {
    id: String,
    width: f64,
    height: f64,
    handle_bounds: Option<NodeHandleBounds>,
    #[serde(default)]
    force: bool,
}

/// Unified Rust/WASM flow engine owning graph state, spatial index, and interaction controllers.
#[wasm_bindgen]
pub struct WasmFlowEngine {
    store: FlowStore,
    pan_zoom: PanZoomEngine,
    drag: DragEngine,
    connection: ConnectionEngine,
    resizer: ResizeEngine,
    last_adopt_ms: f64,
}

#[wasm_bindgen]
impl WasmFlowEngine {
    /// Constructs a new engine instance with optional initial options JSON.
    #[wasm_bindgen(constructor)]
    pub fn new(options: JsValue) -> Result<WasmFlowEngine, JsValue> {
        let opts: FlowOptions = from_js_opt(options)?.unwrap_or_default();
        let mut store = FlowStore::new();
        let pan_zoom = PanZoomEngine::new(
            Viewport::default(),
            opts.min_zoom,
            opts.max_zoom,
            opts.translate_extent,
            Dimensions::new(0.0, 0.0),
        );
        store.options = opts;
        Ok(Self {
            store,
            pan_zoom,
            drag: DragEngine::new(),
            connection: ConnectionEngine::new(),
            resizer: ResizeEngine::new(),
            last_adopt_ms: 0.0,
        })
    }

    /// Updates engine options and syncs zoom/translation extents.
    #[wasm_bindgen(js_name = updateOptions)]
    pub fn update_options(&mut self, options: JsValue) -> Result<(), JsValue> {
        let opts: FlowOptions = from_js(options)?;
        self.pan_zoom.set_scale_extent(opts.min_zoom, opts.max_zoom);
        self.pan_zoom.set_translate_extent(opts.translate_extent);
        self.store.options = opts;
        Ok(())
    }

    /// Adopts a new user node list, resolves subflows, and rebuilds the spatial grid.
    #[wasm_bindgen(js_name = setNodes)]
    pub fn set_nodes(&mut self, nodes: JsValue) -> Result<JsValue, JsValue> {
        let t0 = js_sys::Date::now();
        let list: Vec<Node> = from_js(nodes)?;
        let res = self.store.set_nodes(&list);
        self.last_adopt_ms = js_sys::Date::now() - t0;
        to_js(&AdoptSummary {
            nodes_initialized: res.nodes_initialized,
            has_selected_nodes: res.has_selected_nodes,
            updated_nodes: res.updated_nodes.into_iter().collect(),
        })
    }

    /// Adopts a new edge list and refreshes the multi-key connection index.
    #[wasm_bindgen(js_name = setEdges)]
    pub fn set_edges(&mut self, edges: JsValue) -> Result<(), JsValue> {
        let list: Vec<Edge> = from_js(edges)?;
        self.store.set_edges(&list);
        Ok(())
    }

    /// Applies a batch of measured DOM node dimensions and handle bounds.
    #[wasm_bindgen(js_name = updateNodeMeasurements)]
    pub fn update_node_measurements(&mut self, updates: JsValue) -> Result<JsValue, JsValue> {
        let items: Vec<MeasurementUpdate> = from_js(updates)?;
        let mut all_changes = Vec::new();
        for u in items {
            let changes = self.store.update_node_measurement(
                &u.id,
                Dimensions::new(u.width, u.height),
                u.handle_bounds,
                u.force,
            );
            all_changes.extend(changes);
        }
        to_js(&all_changes)
    }

    /// Returns all adopted internal nodes as a plain JS array.
    #[wasm_bindgen(js_name = getInternalNodes)]
    pub fn get_internal_nodes(&self) -> Result<JsValue, JsValue> {
        let list: Vec<_> = self.store.node_lookup.values().cloned().collect();
        to_js(&list)
    }

    /// Returns a single internal node by ID or `undefined`.
    #[wasm_bindgen(js_name = getInternalNode)]
    pub fn get_internal_node(&self, id: &str) -> Result<JsValue, JsValue> {
        match self.store.node_lookup.get(id) {
            Some(node) => to_js(node),
            None => Ok(JsValue::UNDEFINED),
        }
    }

    /// Returns visible node IDs using the spatial grid when culling is enabled.
    #[wasm_bindgen(js_name = getVisibleNodeIds)]
    pub fn get_visible_node_ids(
        &self,
        only_render_visible: Option<bool>,
    ) -> Result<JsValue, JsValue> {
        let cull = only_render_visible.unwrap_or(self.store.options.only_render_visible_elements);
        let ids = self.store.visible_node_ids(
            self.pan_zoom.viewport_size,
            self.pan_zoom.viewport.to_transform(),
            cull,
        );
        Ok(strings_to_js_array(ids).into())
    }

    /// Returns visible edge IDs.
    #[wasm_bindgen(js_name = getVisibleEdgeIds)]
    pub fn get_visible_edge_ids(
        &self,
        only_render_visible: Option<bool>,
    ) -> Result<JsValue, JsValue> {
        let cull = only_render_visible.unwrap_or(self.store.options.only_render_visible_elements);
        let ids = self.store.visible_edge_ids(
            self.pan_zoom.viewport_size,
            self.pan_zoom.viewport.to_transform(),
            cull,
        );
        Ok(strings_to_js_array(ids).into())
    }

    /// Batch-computes handle positions, SVG paths, and z-indices for all visible edges.
    #[wasm_bindgen(js_name = getEdgeGeometries)]
    pub fn get_edge_geometries(
        &self,
        only_render_visible: Option<bool>,
    ) -> Result<JsValue, JsValue> {
        let cull = only_render_visible.unwrap_or(self.store.options.only_render_visible_elements);
        let geoms = self.store.compute_visible_edge_geometries(
            self.pan_zoom.viewport_size,
            self.pan_zoom.viewport.to_transform(),
            cull,
        );
        to_js(&geoms)
    }

    /// Returns connections attached to a node (optionally filtered by handle type and ID).
    #[wasm_bindgen(js_name = getNodeConnections)]
    pub fn get_node_connections(
        &self,
        node_id: &str,
        handle_type: JsValue,
        handle_id: Option<String>,
    ) -> Result<JsValue, JsValue> {
        let ht: Option<HandleType> = from_js_opt(handle_type)?;
        to_js(&get_connections_from_lookup(
            &self.store.connection_lookup,
            node_id,
            ht,
            handle_id.as_deref(),
        ))
    }

    /// Returns node IDs inside a pane-space selection rectangle.
    #[wasm_bindgen(js_name = getNodesInside)]
    pub fn get_nodes_inside(
        &self,
        rect: JsValue,
        partially: bool,
        exclude_non_selectable: bool,
    ) -> Result<JsValue, JsValue> {
        let r: Rect = from_js(rect)?;
        let ids = get_nodes_inside(
            &self.store.node_lookup,
            r,
            self.pan_zoom.viewport.to_transform(),
            partially,
            exclude_non_selectable,
            Some(&self.store.spatial_grid),
        );
        to_js(&ids)
    }

    /// Returns IDs of nodes intersecting `area`.
    #[wasm_bindgen(js_name = getIntersectingNodeIds)]
    pub fn get_intersecting_node_ids(
        &self,
        area: JsValue,
        partially: bool,
        exclude_id: Option<String>,
    ) -> Result<JsValue, JsValue> {
        let r: Rect = from_js(area)?;
        to_js(&get_intersecting_node_ids(
            &self.store.node_lookup,
            r,
            partially,
            exclude_id.as_deref(),
            Some(&self.store.spatial_grid),
        ))
    }

    /// Checks whether `rect` intersects `area`.
    #[wasm_bindgen(js_name = isRectIntersecting)]
    pub fn is_rect_intersecting(
        &self,
        rect: JsValue,
        area: JsValue,
        partially: bool,
    ) -> Result<bool, JsValue> {
        let r: Rect = from_js(rect)?;
        let a: Rect = from_js(area)?;
        Ok(is_rect_intersecting(r, a, partially))
    }

    /// Computes reparented relative position for `node_id`.
    #[wasm_bindgen(js_name = changeParent)]
    pub fn change_parent(
        &self,
        node_id: &str,
        parent_id: Option<String>,
    ) -> Result<JsValue, JsValue> {
        match change_parent_node(
            node_id,
            &self.store.node_lookup,
            parent_id.as_deref(),
            self.store.options.node_origin,
        ) {
            Some((id, pid, pos)) => {
                #[derive(Serialize)]
                #[serde(rename_all = "camelCase")]
                struct Res {
                    node_id: String,
                    parent_id: Option<String>,
                    x: f64,
                    y: f64,
                }
                to_js(&Res {
                    node_id: id,
                    parent_id: pid,
                    x: pos.x,
                    y: pos.y,
                })
            }
            None => Ok(JsValue::UNDEFINED),
        }
    }

    /// Computes nudge position changes for all selected draggable nodes.
    #[wasm_bindgen(js_name = moveSelectedNodes)]
    pub fn move_selected_nodes(&self, dx: f64, dy: f64) -> Result<JsValue, JsValue> {
        to_js(&self.store.move_selected_nodes(dx, dy))
    }

    /// Computes cascading deletable nodes and edges from the store.
    #[wasm_bindgen(js_name = deleteElements)]
    pub fn delete_elements(
        &self,
        node_ids: JsValue,
        edge_ids: JsValue,
    ) -> Result<JsValue, JsValue> {
        let nids: Vec<String> = from_js(node_ids)?;
        let eids: Vec<String> = from_js(edge_ids)?;
        let nodes: Vec<Node> = self
            .store
            .node_lookup
            .values()
            .map(|n| n.node.clone())
            .collect();
        let edges: Vec<Edge> = self.store.edge_lookup.values().cloned().collect();
        let (del_n, del_e) = get_elements_to_remove(&nids, &eids, &nodes, &edges);
        to_js(&DeletedElementsSummary {
            nodes: del_n,
            edges: del_e,
        })
    }

    // ---- Viewport & PanZoom ----

    /// Updates container width/height used for culling and constraints.
    #[wasm_bindgen(js_name = setViewportSize)]
    pub fn set_viewport_size(&mut self, width: f64, height: f64) {
        self.pan_zoom.set_viewport_size(width, height);
    }

    /// Returns the current camera viewport.
    #[wasm_bindgen(js_name = getViewport)]
    pub fn get_viewport(&self) -> Result<JsValue, JsValue> {
        to_js(&self.pan_zoom.viewport)
    }

    /// Sets the camera viewport immediately (constrained).
    #[wasm_bindgen(js_name = setViewport)]
    pub fn set_viewport(&mut self, viewport: JsValue) -> Result<JsValue, JsValue> {
        let vp: Viewport = from_js(viewport)?;
        to_js(&self.pan_zoom.set_viewport(vp))
    }

    /// Sets the camera viewport using scalar coordinates (avoids JS object deserialization).
    #[wasm_bindgen(js_name = setViewportCoords)]
    pub fn set_viewport_coords(&mut self, x: f64, y: f64, zoom: f64) -> Result<JsValue, JsValue> {
        to_js(&self.pan_zoom.set_viewport(Viewport { x, y, zoom }))
    }

    /// Updates viewport and returns visible node/edge IDs plus O(1) MiniMap viewport in one call.
    #[wasm_bindgen(js_name = updateViewportFrame)]
    #[allow(clippy::too_many_arguments)]
    pub fn update_viewport_frame(
        &mut self,
        x: f64,
        y: f64,
        zoom: f64,
        minimap_width: f64,
        minimap_height: f64,
        offset_scale: Option<f64>,
        only_render_visible: Option<bool>,
    ) -> Result<JsValue, JsValue> {
        let vp = self.pan_zoom.set_viewport(Viewport { x, y, zoom });
        let transform = vp.to_transform();
        let cull = only_render_visible.unwrap_or(self.store.options.only_render_visible_elements);
        let vis_nodes = self
            .store
            .visible_node_ids(self.pan_zoom.viewport_size, transform, cull);
        let vis_edges = self
            .store
            .visible_edge_ids(self.pan_zoom.viewport_size, transform, cull);
        let mm_vp = compute_minimap_viewport(
            &self.store,
            transform,
            self.pan_zoom.viewport_size,
            Dimensions::new(minimap_width, minimap_height),
            offset_scale.unwrap_or(5.0),
        );

        let obj = js_sys::Object::new();
        js_sys::Reflect::set(&obj, &JsValue::from_str("viewport"), &to_js(&vp)?)?;
        js_sys::Reflect::set(
            &obj,
            &JsValue::from_str("visibleNodeIds"),
            &strings_to_js_array(vis_nodes),
        )?;
        js_sys::Reflect::set(
            &obj,
            &JsValue::from_str("visibleEdgeIds"),
            &strings_to_js_array(vis_edges),
        )?;
        js_sys::Reflect::set(&obj, &JsValue::from_str("miniMapViewport"), &to_js(&mm_vp)?)?;
        Ok(obj.into())
    }

    /// Silently syncs the camera viewport from controlled props without emitting move callbacks.
    #[wasm_bindgen(js_name = syncViewport)]
    pub fn sync_viewport(&mut self, viewport: JsValue) -> Result<bool, JsValue> {
        let vp: Viewport = from_js(viewport)?;
        Ok(self.pan_zoom.sync_viewport(vp))
    }

    /// Pans the viewport by `(dx, dy)` screen pixels.
    #[wasm_bindgen(js_name = panBy)]
    pub fn pan_by(&mut self, dx: f64, dy: f64) -> Result<JsValue, JsValue> {
        let (vp, changed) = self.pan_zoom.pan_by(dx, dy);
        #[derive(Serialize)]
        struct Res {
            viewport: Viewport,
            changed: bool,
        }
        to_js(&Res {
            viewport: vp,
            changed,
        })
    }

    /// Zooms to `target_zoom` anchored at pane-relative `focal_point`.
    #[wasm_bindgen(js_name = zoomAt)]
    pub fn zoom_at(
        &mut self,
        target_zoom: f64,
        focal_x: f64,
        focal_y: f64,
    ) -> Result<JsValue, JsValue> {
        to_js(
            &self
                .pan_zoom
                .zoom_at(target_zoom, XYPosition::new(focal_x, focal_y)),
        )
    }

    /// Applies wheel zoom.
    #[wasm_bindgen(js_name = wheelZoom)]
    pub fn wheel_zoom(
        &mut self,
        delta_y: f64,
        delta_mode: u32,
        ctrl_key: bool,
        is_mac: bool,
        focal_x: f64,
        focal_y: f64,
    ) -> Result<JsValue, JsValue> {
        to_js(&self.pan_zoom.zoom_by_wheel(
            delta_y,
            delta_mode,
            ctrl_key,
            is_mac,
            XYPosition::new(focal_x, focal_y),
        ))
    }

    /// Applies wheel pan (`panOnScroll`).
    #[wasm_bindgen(js_name = wheelPan)]
    #[allow(clippy::too_many_arguments)]
    pub fn wheel_pan(
        &mut self,
        delta_x: f64,
        delta_y: f64,
        delta_mode: u32,
        shift_key: bool,
        is_mac: bool,
        mode: JsValue,
        speed: f64,
    ) -> Result<JsValue, JsValue> {
        let m: PanOnScrollMode = from_js_opt(mode)?.unwrap_or(PanOnScrollMode::Free);
        to_js(
            &self
                .pan_zoom
                .pan_by_scroll(delta_x, delta_y, delta_mode, shift_key, is_mac, m, speed),
        )
    }

    /// Starts a pane pointer drag gesture.
    #[wasm_bindgen(js_name = panPointerDown)]
    pub fn pan_pointer_down(&mut self, x: f64, y: f64) {
        self.pan_zoom.pointer_down(x, y);
    }

    /// Updates a pane pointer drag gesture.
    #[wasm_bindgen(js_name = panPointerMove)]
    pub fn pan_pointer_move(&mut self, x: f64, y: f64, threshold: f64) -> Result<JsValue, JsValue> {
        match self.pan_zoom.pointer_move(x, y, threshold) {
            Some((viewport, just_started)) => to_js(&PanPointerMoveSummary {
                viewport,
                just_started,
            }),
            None => Ok(JsValue::UNDEFINED),
        }
    }

    /// Ends a pane pointer drag gesture.
    #[wasm_bindgen(js_name = panPointerUp)]
    pub fn pan_pointer_up(&mut self) -> bool {
        self.pan_zoom.pointer_up()
    }

    /// Begins a pinch gesture.
    #[wasm_bindgen(js_name = pinchStart)]
    pub fn pinch_start(&mut self, x1: f64, y1: f64, x2: f64, y2: f64) {
        self.pan_zoom
            .pinch_start(XYPosition::new(x1, y1), XYPosition::new(x2, y2));
    }

    /// Updates a pinch gesture.
    #[wasm_bindgen(js_name = pinchMove)]
    pub fn pinch_move(&mut self, x1: f64, y1: f64, x2: f64, y2: f64) -> Result<JsValue, JsValue> {
        match self
            .pan_zoom
            .pinch_move(XYPosition::new(x1, y1), XYPosition::new(x2, y2))
        {
            Some(vp) => to_js(&vp),
            None => Ok(JsValue::UNDEFINED),
        }
    }

    /// Ends a pinch gesture.
    #[wasm_bindgen(js_name = pinchEnd)]
    pub fn pinch_end(&mut self) {
        self.pan_zoom.pinch_end();
    }

    /// Starts an animated viewport transition.
    #[wasm_bindgen(js_name = startViewportTransition)]
    pub fn start_viewport_transition(
        &mut self,
        target: JsValue,
        duration_ms: f64,
        interpolate: JsValue,
        now_ms: f64,
    ) -> Result<JsValue, JsValue> {
        let vp: Viewport = from_js(target)?;
        let interp: ViewportInterpolate =
            from_js_opt(interpolate)?.unwrap_or(ViewportInterpolate::Smooth);
        match self
            .pan_zoom
            .start_transition(vp, duration_ms, interp, now_ms)
        {
            Some(immediate) => to_js(&TickSummary {
                viewport: immediate,
                done: true,
            }),
            None => Ok(JsValue::UNDEFINED),
        }
    }

    /// Advances the active viewport transition.
    #[wasm_bindgen(js_name = tickViewportTransition)]
    pub fn tick_viewport_transition(&mut self, now_ms: f64) -> Result<JsValue, JsValue> {
        match self.pan_zoom.tick_transition(now_ms) {
            Some((viewport, done)) => to_js(&TickSummary { viewport, done }),
            None => Ok(JsValue::UNDEFINED),
        }
    }

    /// Samples the active viewport transition at an already-eased interpolation factor `t`.
    #[wasm_bindgen(js_name = sampleTransitionAt)]
    pub fn sample_transition_at(&mut self, t: f64) -> Result<JsValue, JsValue> {
        match self.pan_zoom.sample_transition_at(t) {
            Some(viewport) => to_js(&viewport),
            None => Ok(JsValue::UNDEFINED),
        }
    }

    /// Snaps the active viewport transition to its constrained target and clears it.
    #[wasm_bindgen(js_name = finishViewportTransition)]
    pub fn finish_viewport_transition(&mut self) -> Result<JsValue, JsValue> {
        match self.pan_zoom.finish_transition() {
            Some(viewport) => to_js(&viewport),
            None => Ok(JsValue::UNDEFINED),
        }
    }

    /// Cancels any active viewport transition.
    #[wasm_bindgen(js_name = cancelViewportTransition)]
    pub fn cancel_viewport_transition(&mut self) {
        self.pan_zoom.cancel_transition();
    }

    /// Computes a viewport fitting current nodes.
    #[wasm_bindgen(js_name = computeFitView)]
    pub fn compute_fit_view(&self, options: JsValue) -> Result<JsValue, JsValue> {
        let opts: FitViewOptions = from_js_opt(options)?.unwrap_or_default();
        match self
            .store
            .compute_fit_view_viewport(self.pan_zoom.viewport_size, &opts)
        {
            Some(vp) => to_js(&vp),
            None => Ok(JsValue::UNDEFINED),
        }
    }

    /// Computes a viewport centered on `(x, y)` at optional `zoom`.
    #[wasm_bindgen(js_name = computeSetCenter)]
    pub fn compute_set_center(
        &self,
        x: f64,
        y: f64,
        zoom: Option<f64>,
    ) -> Result<JsValue, JsValue> {
        let z = zoom.unwrap_or(self.pan_zoom.viewport.zoom);
        to_js(
            &self
                .store
                .compute_set_center_viewport(x, y, z, self.pan_zoom.viewport_size),
        )
    }

    /// Computes a viewport enclosing `bounds`.
    #[wasm_bindgen(js_name = computeFitBounds)]
    pub fn compute_fit_bounds(
        &self,
        bounds: JsValue,
        padding: JsValue,
    ) -> Result<JsValue, JsValue> {
        let rect: Rect = from_js(bounds)?;
        let pad: Padding = from_js_opt(padding)?.unwrap_or_default();
        to_js(&get_viewport_for_bounds(
            rect,
            self.pan_zoom.viewport_size.width,
            self.pan_zoom.viewport_size.height,
            self.pan_zoom.min_zoom,
            self.pan_zoom.max_zoom,
            &pad,
        ))
    }

    /// Projects pane-relative screen coordinates into flow space.
    #[wasm_bindgen(js_name = screenToFlowPosition)]
    pub fn screen_to_flow_position(
        &self,
        x: f64,
        y: f64,
        snap_to_grid: Option<bool>,
    ) -> Result<JsValue, JsValue> {
        let p = point_to_renderer_point(
            XYPosition::new(x, y),
            self.pan_zoom.viewport.to_transform(),
            snap_to_grid.unwrap_or(false),
            self.store.options.snap_grid,
        );
        to_js(&p)
    }

    /// Projects flow-space coordinates into pane-relative screen coordinates.
    #[wasm_bindgen(js_name = flowToScreenPosition)]
    pub fn flow_to_screen_position(&self, x: f64, y: f64) -> Result<JsValue, JsValue> {
        let p =
            renderer_point_to_point(XYPosition::new(x, y), self.pan_zoom.viewport.to_transform());
        to_js(&p)
    }

    // ---- Drag ----

    /// Starts a node or multi-selection drag gesture.
    #[wasm_bindgen(js_name = startDrag)]
    pub fn start_drag(
        &mut self,
        screen_x: f64,
        screen_y: f64,
        flow_x: f64,
        flow_y: f64,
        node_id: Option<String>,
        multi_selection_active: bool,
    ) -> Result<JsValue, JsValue> {
        to_js(&self.drag.start(
            XYPosition::new(screen_x, screen_y),
            XYPosition::new(flow_x, flow_y),
            node_id,
            multi_selection_active,
            &self.store,
        ))
    }

    /// Updates an active node drag gesture.
    #[wasm_bindgen(js_name = updateDrag)]
    pub fn update_drag(
        &mut self,
        screen_x: f64,
        screen_y: f64,
        flow_x: f64,
        flow_y: f64,
        multi_selection_active: bool,
    ) -> Result<JsValue, JsValue> {
        to_js(&self.drag.update(
            XYPosition::new(screen_x, screen_y),
            XYPosition::new(flow_x, flow_y),
            multi_selection_active,
            &self.store,
        ))
    }

    /// Constrains auto-pan delta while dragging extent-limited nodes.
    #[wasm_bindgen(js_name = constrainAutoPan)]
    pub fn constrain_auto_pan(&self, dx: f64, dy: f64) -> Result<JsValue, JsValue> {
        let (cx, cy) = self.drag.constrain_auto_pan((dx, dy), &self.store);
        to_js(&[cx, cy])
    }

    /// Ends the active node drag gesture.
    #[wasm_bindgen(js_name = endDrag)]
    pub fn end_drag(&mut self) -> Result<JsValue, JsValue> {
        let (changed, changes, drag_items) = self.drag.end();
        to_js(&DragEndSummary {
            changed,
            changes,
            drag_items,
        })
    }

    // ---- Connections ----

    /// Finds the closest handle to a flow coordinate within `connectionRadius`.
    #[wasm_bindgen(js_name = getClosestHandle)]
    pub fn get_closest_handle(
        &self,
        flow_x: f64,
        flow_y: f64,
        from_node_id: &str,
        from_type: JsValue,
        from_handle_id: Option<String>,
        radius: Option<f64>,
    ) -> Result<JsValue, JsValue> {
        let ft: HandleType = from_js(from_type)?;
        match get_closest_handle(
            XYPosition::new(flow_x, flow_y),
            radius.unwrap_or(self.store.options.connection_radius),
            from_node_id,
            ft,
            from_handle_id.as_deref(),
            &self.store,
        ) {
            Some(h) => to_js(&h),
            None => Ok(JsValue::UNDEFINED),
        }
    }

    /// Begins a handle connection gesture.
    #[wasm_bindgen(js_name = startConnection)]
    pub fn start_connection(
        &mut self,
        node_id: &str,
        handle_type: JsValue,
        handle_id: Option<String>,
        pointer_x: f64,
        pointer_y: f64,
    ) -> Result<JsValue, JsValue> {
        let ht: HandleType = from_js(handle_type)?;
        match self.connection.start(
            node_id,
            ht,
            handle_id.as_deref(),
            XYPosition::new(pointer_x, pointer_y),
            &self.store,
        ) {
            Some(s) => to_js(&s),
            None => Ok(JsValue::UNDEFINED),
        }
    }

    /// Updates an active handle connection gesture.
    #[wasm_bindgen(js_name = updateConnection)]
    pub fn update_connection(
        &mut self,
        pointer_x: f64,
        pointer_y: f64,
        candidate_handle: JsValue,
        is_connectable: bool,
        custom_valid: Option<bool>,
    ) -> Result<JsValue, JsValue> {
        let cand: Option<HandleBounds> = from_js_opt(candidate_handle)?;
        let (state, connection) = self.connection.update(
            XYPosition::new(pointer_x, pointer_y),
            self.pan_zoom.viewport.to_transform(),
            cand,
            is_connectable,
            custom_valid,
            &self.store,
        );
        to_js(&ConnectionUpdateSummary { state, connection })
    }

    /// Finalizes the active connection gesture.
    #[wasm_bindgen(js_name = endConnection)]
    pub fn end_connection(&mut self) -> Result<JsValue, JsValue> {
        to_js(&self.connection.end(self.pan_zoom.viewport.to_transform()))
    }

    /// Cancels the active connection gesture.
    #[wasm_bindgen(js_name = cancelConnection)]
    pub fn cancel_connection(&mut self) {
        self.connection.cancel();
    }

    // ---- Resizer ----

    /// Begins resizing `node_id`.
    #[wasm_bindgen(js_name = startResize)]
    // Flat arguments match the wasm-bindgen JS call signature without an extra wrapper object.
    #[expect(clippy::too_many_arguments)]
    pub fn start_resize(
        &mut self,
        node_id: &str,
        control_position: JsValue,
        flow_x: f64,
        flow_y: f64,
        boundaries: JsValue,
        keep_aspect_ratio: bool,
        resize_direction: JsValue,
    ) -> Result<JsValue, JsValue> {
        let cp = from_js(control_position)?;
        let b: ResizeBoundaries = from_js_opt(boundaries)?.unwrap_or_default();
        let dir: Option<ResizeControlDirection> = from_js_opt(resize_direction)?;
        match self.resizer.start(
            node_id,
            cp,
            XYPosition::new(flow_x, flow_y),
            b,
            keep_aspect_ratio,
            dir,
            &self.store,
        ) {
            Some(params) => to_js(&params),
            None => Ok(JsValue::UNDEFINED),
        }
    }

    /// Updates an active resize gesture.
    #[wasm_bindgen(js_name = updateResize)]
    pub fn update_resize(&mut self, flow_x: f64, flow_y: f64) -> Result<JsValue, JsValue> {
        to_js(
            &self
                .resizer
                .update(XYPosition::new(flow_x, flow_y), &self.store),
        )
    }

    /// Ends the active resize gesture.
    #[wasm_bindgen(js_name = endResize)]
    pub fn end_resize(&mut self) -> Result<JsValue, JsValue> {
        match self.resizer.end() {
            Some((params, change)) => to_js(&ResizeEndSummary { params, change }),
            None => Ok(JsValue::UNDEFINED),
        }
    }

    // ---- MiniMap ----

    /// Computes MiniMap layout (viewBox, cutout mask path, visible node rects).
    #[wasm_bindgen(js_name = computeMiniMapLayout)]
    pub fn compute_minimap_layout(
        &self,
        minimap_width: f64,
        minimap_height: f64,
        offset_scale: Option<f64>,
    ) -> Result<JsValue, JsValue> {
        let layout = compute_minimap_layout(
            &self.store,
            self.pan_zoom.viewport.to_transform(),
            self.pan_zoom.viewport_size,
            Dimensions::new(minimap_width, minimap_height),
            offset_scale.unwrap_or(5.0),
        );
        to_js(&layout)
    }

    /// Computes only the MiniMap SVG viewport, scale, and cutout mask path in O(1).
    #[wasm_bindgen(js_name = computeMiniMapViewport)]
    pub fn compute_minimap_viewport(
        &self,
        minimap_width: f64,
        minimap_height: f64,
        offset_scale: Option<f64>,
    ) -> Result<JsValue, JsValue> {
        let vp = compute_minimap_viewport(
            &self.store,
            self.pan_zoom.viewport.to_transform(),
            self.pan_zoom.viewport_size,
            Dimensions::new(minimap_width, minimap_height),
            offset_scale.unwrap_or(5.0),
        );
        to_js(&vp)
    }

    /// Returns visible node rectangles for the MiniMap SVG (cache across pan/zoom frames).
    #[wasm_bindgen(js_name = getMiniMapNodes)]
    pub fn get_minimap_nodes(&self) -> Result<JsValue, JsValue> {
        to_js(&get_minimap_nodes(&self.store))
    }

    /// Packs visible MiniMap node rects into a flat `Float64Array` (`[x, y, w, h, selected, ...]`).
    #[wasm_bindgen(js_name = getMiniMapNodeRects)]
    pub fn get_minimap_node_rects(&self) -> js_sys::Float64Array {
        let nodes = get_minimap_nodes(&self.store);
        let mut packed = Vec::with_capacity(nodes.len() * 5);
        for n in nodes {
            packed.push(n.x);
            packed.push(n.y);
            packed.push(n.width);
            packed.push(n.height);
            packed.push(if n.selected { 1.0 } else { 0.0 });
        }
        js_sys::Float64Array::from(packed.as_slice())
    }

    /// Pans the viewport from a MiniMap pointer drag delta.
    #[wasm_bindgen(js_name = computeMiniMapPan)]
    pub fn compute_minimap_pan(
        &mut self,
        delta_x: f64,
        delta_y: f64,
        view_scale: f64,
        inverse_pan: bool,
    ) -> Result<JsValue, JsValue> {
        let next = compute_minimap_pan_viewport(
            delta_x,
            delta_y,
            view_scale,
            self.pan_zoom.viewport,
            inverse_pan,
        );
        to_js(&self.pan_zoom.set_viewport(next))
    }

    /// Computes target zoom from a MiniMap wheel event.
    #[wasm_bindgen(js_name = computeMiniMapZoom)]
    pub fn compute_minimap_zoom(
        &mut self,
        delta_y: f64,
        delta_mode: u32,
        ctrl_key: bool,
        is_mac: bool,
        zoom_step: f64,
    ) -> Result<JsValue, JsValue> {
        let next_zoom = compute_minimap_wheel_zoom(
            delta_y,
            delta_mode,
            ctrl_key,
            is_mac,
            zoom_step,
            self.pan_zoom.viewport.zoom,
        );
        let center = XYPosition::new(
            self.pan_zoom.viewport_size.width / 2.0,
            self.pan_zoom.viewport_size.height / 2.0,
        );
        to_js(&self.pan_zoom.zoom_at(next_zoom, center))
    }

    /// Returns telemetry metrics for the DevTools / Stress benchmark HUD.
    #[wasm_bindgen(js_name = getMetrics)]
    pub fn get_metrics(&self) -> Result<JsValue, JsValue> {
        let tr = self.pan_zoom.viewport.to_transform();
        let vis_n = self
            .store
            .visible_node_ids(self.pan_zoom.viewport_size, tr, true)
            .len();
        let vis_e = self
            .store
            .visible_edge_ids(self.pan_zoom.viewport_size, tr, true)
            .len();
        to_js(&EngineMetrics {
            node_count: self.store.node_lookup.len(),
            edge_count: self.store.edge_lookup.len(),
            visible_node_count: vis_n,
            visible_edge_count: vis_e,
            nodes_initialized: self.store.nodes_initialized,
            zoom: self.pan_zoom.viewport.zoom,
            last_adopt_ms: self.last_adopt_ms,
        })
    }
}
