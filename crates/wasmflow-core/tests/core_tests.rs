use serde_json::json;
use wasmflow_core::*;

fn make_node(id: &str, x: f64, y: f64, w: f64, h: f64) -> Node {
    Node {
        id: id.to_string(),
        position: XYPosition::new(x, y),
        measured: Some(MeasuredDimensions {
            width: Some(w),
            height: Some(h),
        }),
        ..Node::default()
    }
}

fn make_edge(id: &str, source: &str, target: &str) -> Edge {
    Edge {
        id: id.to_string(),
        source: source.to_string(),
        target: target.to_string(),
        ..Edge::default()
    }
}

#[test]
fn bezier_path_should_produce_valid_cubic_svg_for_all_handle_pairs() {
    let positions = [
        Position::Left,
        Position::Top,
        Position::Right,
        Position::Bottom,
    ];
    for sp in positions {
        for tp in positions {
            let res = get_bezier_path(0.0, 0.0, sp, 200.0, 100.0, tp, 0.25);
            assert!(res.path.starts_with("M0,0 C"));
            assert!(res.path.ends_with("200,100"));
            assert!(res.label_x.is_finite());
            assert!(res.label_y.is_finite());
        }
    }
}

#[test]
fn simple_bezier_and_straight_paths_should_compute_expected_centers() {
    let straight = get_straight_path(0.0, 0.0, 100.0, 50.0);
    assert_eq!(straight.path, "M 0,0L 100,50");
    assert_eq!(straight.label_x, 50.0);
    assert_eq!(straight.label_y, 25.0);

    let simple = get_simple_bezier_path(0.0, 0.0, Position::Right, 100.0, 100.0, Position::Left);
    assert_eq!(simple.path, "M0,0 C50,0 50,100 100,100");
    assert_eq!(simple.label_x, 50.0);
    assert_eq!(simple.label_y, 50.0);
}

#[test]
fn smoothstep_and_step_paths_should_handle_all_16_direction_pairs() {
    let positions = [
        Position::Left,
        Position::Top,
        Position::Right,
        Position::Bottom,
    ];
    for sp in positions {
        for tp in positions {
            let smooth = get_smooth_step_path(SmoothStepParams {
                source_x: 10.0,
                source_y: 20.0,
                source_position: sp,
                target_x: 180.0,
                target_y: 120.0,
                target_position: tp,
                ..SmoothStepParams::default()
            });
            assert!(smooth.path.starts_with("M10 20"));
            assert!(smooth.path.ends_with("L180 120"));

            let step = get_step_path(10.0, 20.0, sp, 180.0, 120.0, tp, 20.0);
            assert!(step.path.starts_with("M10 20"));
            assert!(step.path.ends_with("L180 120"));
        }
    }
}

#[test]
fn smoothstep_should_respect_step_position_and_collinear_pruning() {
    let res = get_smooth_step_path(SmoothStepParams {
        source_x: 0.0,
        source_y: 0.0,
        source_position: Position::Right,
        target_x: 200.0,
        target_y: 0.0,
        target_position: Position::Left,
        border_radius: 5.0,
        offset: 20.0,
        step_position: 0.25,
        center_x: None,
        center_y: None,
    });
    assert_eq!(res.label_x, 60.0);
    assert_eq!(res.label_y, 0.0);
    assert!(!res.path.contains('Q'));
}

#[test]
fn marker_ids_should_be_sorted_and_deduplicated() {
    let m1 = EdgeMarkerType::Config(EdgeMarker {
        marker_type: MarkerType::ArrowClosed,
        color: Some("#ff0073".to_string()),
        width: Some(20.0),
        height: Some(20.0),
        marker_units: None,
        orient: None,
        stroke_width: None,
    });
    let id = get_marker_id(Some(&m1), Some("flow1"));
    assert_eq!(
        id,
        "flow1__color=#ff0073&height=20&type=arrowclosed&width=20"
    );

    let mut e1 = make_edge("e1", "a", "b");
    e1.marker_end = Some(m1.clone());
    let mut e2 = make_edge("e2", "b", "c");
    e2.marker_end = Some(m1);

    let defs = create_marker_ids(&[e1, e2], Some("flow1"), None, None, None);
    assert_eq!(defs.len(), 1);
    assert_eq!(defs[0].id, id);
}

#[test]
fn changeset_should_apply_remove_precedence_replace_data_merge_and_dimensions() {
    let mut n1 = make_node("1", 0.0, 0.0, 100.0, 40.0);
    n1.data = json!({ "label": "old", "keep": true });
    let n2 = make_node("2", 10.0, 20.0, 50.0, 50.0);
    let n3 = make_node("3", 30.0, 40.0, 50.0, 50.0);

    let next = apply_node_changes(
        &[n1, n2],
        &[
            NodeChange::data("1", json!({ "label": "new" }), false),
            NodeChange::select("1", true),
            NodeChange::Dimensions {
                id: "1".to_string(),
                dimensions: Some(Dimensions::new(180.0, 60.0)),
                resizing: Some(true),
                set_attributes: Some(SetAttributes::All(true)),
            },
            NodeChange::position("2", XYPosition::new(99.0, 88.0)),
            NodeChange::remove("2"),
            NodeChange::add(n3),
        ],
    );

    assert_eq!(next.len(), 2);
    assert_eq!(next[0].id, "1");
    assert_eq!(next[0].selected, Some(true));
    assert_eq!(next[0].width, Some(180.0));
    assert_eq!(next[0].height, Some(60.0));
    assert_eq!(next[0].resizing, Some(true));
    assert_eq!(next[0].data, json!({ "label": "new", "keep": true }));
    assert_eq!(next[1].id, "3");
}

#[test]
fn adopt_user_nodes_should_resolve_out_of_order_nested_subflows_and_z_modes() {
    let mut grandchild = make_node("gc", 10.0, 20.0, 40.0, 20.0);
    grandchild.parent_id = Some("child".to_string());

    let mut child = make_node("child", 30.0, 40.0, 120.0, 100.0);
    child.parent_id = Some("root".to_string());

    let root = make_node("root", 100.0, 200.0, 300.0, 300.0);

    let mut store = FlowStore::new();
    store.options.z_index_mode = ZIndexMode::Auto;
    let res = store.set_nodes(&[grandchild, child, root]);

    assert!(res.nodes_initialized);
    assert_eq!(
        store.node_lookup["gc"].internals.position_absolute,
        XYPosition::new(140.0, 260.0)
    );
    assert!(store.node_lookup["root"].internals.is_parent);
    assert!(store.node_lookup["child"].internals.is_parent);
    assert!(store.node_lookup["gc"].internals.z > store.node_lookup["child"].internals.z);
    assert!(store.node_lookup["child"].internals.z > store.node_lookup["root"].internals.z);
}

#[test]
fn get_viewport_for_bounds_should_handle_px_percent_and_asymmetric_padding() {
    let bounds = Rect::new(0.0, 0.0, 400.0, 200.0);
    let vp_px = get_viewport_for_bounds(
        bounds,
        800.0,
        600.0,
        0.5,
        2.0,
        &Padding::Uniform(PaddingWithUnit::Unit("20px".to_string())),
    );
    assert!((vp_px.zoom - 1.9).abs() < 1e-6);

    let vp_asym = get_viewport_for_bounds(
        bounds,
        800.0,
        600.0,
        0.5,
        2.0,
        &Padding::Sides {
            top: Some(PaddingWithUnit::Number(100.0)),
            bottom: Some(PaddingWithUnit::Number(10.0)),
            left: Some(PaddingWithUnit::Unit("5%".to_string())),
            right: Some(PaddingWithUnit::Unit("5%".to_string())),
            x: None,
            y: None,
        },
    );
    assert!(vp_asym.y >= 99.0);
}

#[test]
fn get_elements_to_remove_should_cascade_children_and_connected_edges() {
    let parent = make_node("p", 0.0, 0.0, 200.0, 200.0);
    let mut child = make_node("c", 10.0, 10.0, 50.0, 50.0);
    child.parent_id = Some("p".to_string());
    let mut locked = make_node("l", 300.0, 0.0, 50.0, 50.0);
    locked.deletable = Some(false);
    let other = make_node("o", 400.0, 0.0, 50.0, 50.0);

    let e1 = make_edge("e1", "c", "o");
    let mut e_locked = make_edge("e2", "p", "o");
    e_locked.deletable = Some(false);

    let (del_nodes, del_edges) = get_elements_to_remove(
        &["p".to_string(), "l".to_string()],
        &[],
        &[parent, child, locked, other],
        &[e1, e_locked],
    );
    let del_n_ids: Vec<&str> = del_nodes.iter().map(|n| n.id.as_str()).collect();
    let del_e_ids: Vec<&str> = del_edges.iter().map(|e| e.id.as_str()).collect();
    assert_eq!(del_n_ids, vec!["p", "c"]);
    assert_eq!(del_e_ids, vec!["e1"]);
}

#[test]
fn panzoom_engine_should_constrain_zoom_and_interpolate_transitions() {
    let mut pz = PanZoomEngine::new(
        Viewport {
            x: 0.0,
            y: 0.0,
            zoom: 1.0,
        },
        0.5,
        2.0,
        [[0.0, 0.0], [1000.0, 800.0]],
        Dimensions::new(500.0, 400.0),
    );
    let zoomed = pz.zoom_at(5.0, XYPosition::new(250.0, 200.0));
    assert_eq!(zoomed.zoom, 2.0);

    let target = Viewport {
        x: -200.0,
        y: -150.0,
        zoom: 1.5,
    };
    assert!(pz
        .start_transition(target, 200.0, ViewportInterpolate::Smooth, 0.0)
        .is_none());
    let (mid, done_mid) = pz.tick_transition(100.0).expect("active transition");
    assert!(!done_mid);
    assert!(mid.zoom > 1.0 && mid.zoom < 2.1);

    let (end, done_end) = pz.tick_transition(200.0).expect("completed transition");
    assert!(done_end);
    assert_eq!(end.zoom, target.zoom);
}

#[test]
fn drag_engine_should_deduplicate_selected_children_and_snap_consistently() {
    let mut parent = make_node("p", 0.0, 0.0, 200.0, 200.0);
    parent.selected = Some(true);
    let mut child = make_node("c", 20.0, 20.0, 50.0, 50.0);
    child.parent_id = Some("p".to_string());
    child.selected = Some(true);
    let mut sibling = make_node("s", 250.0, 0.0, 50.0, 50.0);
    sibling.selected = Some(true);

    let mut store = FlowStore::new();
    store.options.snap_to_grid = true;
    store.options.snap_grid = [20.0, 20.0];
    store.options.node_drag_threshold = 0.0;
    store.set_nodes(&[parent, child, sibling]);

    let mut drag = DragEngine::new();
    let start = drag.start(
        XYPosition::new(0.0, 0.0),
        XYPosition::new(0.0, 0.0),
        Some("p".to_string()),
        false,
        &store,
    );
    assert_eq!(start.drag_items.len(), 2);

    let update = drag.update(
        XYPosition::new(37.0, 19.0),
        XYPosition::new(37.0, 19.0),
        false,
        &store,
    );
    assert!(update.changed);
    assert_eq!(update.changes.len(), 2);
}

#[test]
fn resize_engine_should_respect_aspect_ratio_and_compensate_children() {
    let parent = make_node("p", 100.0, 100.0, 200.0, 100.0);
    let mut child = make_node("c", 50.0, 40.0, 40.0, 40.0);
    child.parent_id = Some("p".to_string());
    child.extent = Some(NodeExtent::Parent);

    let mut store = FlowStore::new();
    store.set_nodes(&[parent, child]);

    let mut resizer = ResizeEngine::new();
    let start = resizer
        .start(
            "p",
            ControlPosition::TopLeft,
            XYPosition::new(100.0, 100.0),
            ResizeBoundaries {
                min_width: 50.0,
                max_width: 500.0,
                min_height: 50.0,
                max_height: 500.0,
            },
            true,
            None,
            &store,
        )
        .expect("resize start");
    assert_eq!(start.width, 200.0);

    let upd = resizer.update(XYPosition::new(60.0, 80.0), &store);
    assert!(upd.changed);
    assert!((upd.params.width / upd.params.height - 2.0).abs() < 0.05);
    assert!(upd.changes.iter().any(|c| c.id() == "c"));
}

#[test]
fn spatial_grid_should_match_brute_force_over_2000_nodes() {
    let mut grid = SpatialGrid::default();
    let mut nodes = Vec::with_capacity(2000);
    for i in 0..2000 {
        let col = (i % 50) as f64;
        let row = (i / 50) as f64;
        let n = make_node(&format!("n{i}"), col * 180.0, row * 110.0, 140.0, 60.0);
        grid.upsert(&n.id, node_to_rect(&n, [0.0, 0.0]));
        nodes.push(n);
    }

    let query = Rect::new(500.0, 300.0, 800.0, 600.0);
    let mut spatial_hits = grid.query_rect(&query);
    spatial_hits.sort();

    let mut brute_hits: Vec<String> = nodes
        .iter()
        .filter(|n| {
            let r = node_to_rect(n, [0.0, 0.0]);
            query.x <= r.x + r.width
                && query.x + query.width >= r.x
                && query.y <= r.y + r.height
                && query.y + query.height >= r.y
        })
        .map(|n| n.id.clone())
        .collect();
    brute_hits.sort();

    assert_eq!(spatial_hits, brute_hits);
}

#[test]
fn visible_node_ids_with_spatial_grid_matches_brute_force_with_special_flags() {
    let mut store = FlowStore::new();
    let mut nodes = Vec::with_capacity(2000);
    for i in 0..2000 {
        let col = (i % 50) as f64;
        let row = (i / 50) as f64;
        let mut n = make_node(&format!("n{i}"), col * 180.0, row * 110.0, 140.0, 60.0);
        if i % 37 == 0 {
            n.hidden = Some(true);
        }
        if i == 1995 {
            n.dragging = Some(true);
        }
        if i != 1990 {
            n.handles = Some(vec![wasmflow_core::NodeHandle {
                id: Some("s".to_string()),
                handle_type: wasmflow_core::HandleType::Source,
                position: Position::Bottom,
                x: 70.0,
                y: 60.0,
                width: Some(6.0),
                height: Some(6.0),
            }]);
        }
        nodes.push(n);
    }
    store.set_nodes(&nodes);

    let transform = [-450.0, -280.0, 1.0];
    let vp_size = Dimensions::new(800.0, 600.0);
    let indexed = store.visible_node_ids(vp_size, transform, true);
    let brute = get_nodes_inside(
        &store.node_lookup,
        Rect::new(0.0, 0.0, vp_size.width, vp_size.height),
        transform,
        true,
        false,
        None,
    );
    assert_eq!(indexed, brute);
    assert!(indexed.contains(&"n1990".to_string()));
    assert!(indexed.contains(&"n1995".to_string()));
}

#[test]
fn visible_edge_ids_with_edge_grid_matches_brute_force_including_spanning_edge() {
    let mut store = FlowStore::new();
    let mut nodes = Vec::new();
    for i in 0..500 {
        let col = (i % 25) as f64;
        let row = (i / 25) as f64;
        nodes.push(make_node(
            &format!("n{i}"),
            col * 240.0,
            row * 160.0,
            150.0,
            60.0,
        ));
    }
    let mut edges = Vec::new();
    for i in 0..499 {
        edges.push(Edge {
            id: format!("e{i}"),
            source: format!("n{i}"),
            target: format!("n{}", i + 1),
            ..Default::default()
        });
    }
    // Add a giant viewport-spanning edge whose endpoints sit far outside the viewport.
    edges.push(Edge {
        id: "e-spanning".to_string(),
        source: "n0".to_string(),
        target: "n499".to_string(),
        ..Default::default()
    });
    store.set_nodes(&nodes);
    store.set_edges(&edges);

    let transform = [-2200.0, -1100.0, 1.0];
    let vp_size = Dimensions::new(800.0, 600.0);
    let indexed = store.visible_edge_ids(vp_size, transform, true);
    let brute: Vec<String> = store
        .edge_lookup
        .values()
        .filter(|e| {
            let src = &store.node_lookup[&e.source];
            let tgt = &store.node_lookup[&e.target];
            is_edge_visible(src, tgt, vp_size.width, vp_size.height, transform)
        })
        .map(|e| e.id.clone())
        .collect();
    assert_eq!(indexed, brute);
    assert!(indexed.contains(&"e-spanning".to_string()));
}

#[test]
fn minimap_viewport_and_nodes_match_full_layout() {
    let mut store = FlowStore::new();
    store.set_nodes(&[
        make_node("a", 0.0, 0.0, 120.0, 60.0),
        make_node("b", 400.0, 250.0, 140.0, 80.0),
    ]);
    let transform = [-40.0, -20.0, 1.25];
    let flow = Dimensions::new(1280.0, 720.0);
    let mm = Dimensions::new(200.0, 150.0);
    let full = compute_minimap_layout(&store, transform, flow, mm, 5.0);
    let vp = compute_minimap_viewport(&store, transform, flow, mm, 5.0);
    let nodes = get_minimap_nodes(&store);

    assert_eq!(vp.view_box, full.view_box);
    assert_eq!(vp.x, full.x);
    assert_eq!(vp.y, full.y);
    assert_eq!(vp.width, full.width);
    assert_eq!(vp.height, full.height);
    assert_eq!(vp.view_scale, full.view_scale);
    assert_eq!(vp.view_bb, full.view_bb);
    assert_eq!(vp.mask_path, full.mask_path);
    assert_eq!(nodes, full.nodes);
}
