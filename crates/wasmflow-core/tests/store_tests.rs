use indexmap::IndexMap;
use rustc_hash::FxHashMap;
use serde_json::json;
use wasmflow_core::*;

fn node(id: &str, x: f64, y: f64, w: f64, h: f64) -> Node {
    Node {
        id: id.to_string(),
        position: XYPosition::new(x, y),
        data: json!({ "label": "node" }),
        measured: Some(MeasuredDimensions {
            width: Some(w),
            height: Some(h),
        }),
        ..Node::default()
    }
}

fn default_adopt_opts() -> AdoptOptions {
    AdoptOptions {
        node_origin: [0.0, 0.0],
        node_extent: INFINITE_EXTENT,
        elevate_nodes_on_select: true,
        z_index_mode: ZIndexMode::Basic,
    }
}

fn setup(nodes: &[Node], options: AdoptOptions) -> IndexMap<String, InternalNode> {
    let mut node_lookup = IndexMap::new();
    let mut parent_lookup = FxHashMap::default();
    adopt_user_nodes(nodes, &mut node_lookup, &mut parent_lookup, options);
    node_lookup
}

#[test]
fn adopt_user_nodes_builds_the_node_lookup() {
    let lookup = setup(&[node("1", 250.0, 5.0, 100.0, 50.0)], default_adopt_opts());
    assert_eq!(lookup.len(), 1);
    assert!(lookup.contains_key("1"));
}

#[test]
fn adopt_user_nodes_calculates_position_absolute_with_node_origin() {
    let mut opts = default_adopt_opts();
    opts.node_origin = [0.5, 0.5];
    let lookup = setup(&[node("1", 250.0, 5.0, 100.0, 50.0)], opts);
    assert_eq!(
        lookup["1"].internals.position_absolute,
        XYPosition::new(250.0 - 100.0 / 2.0, 5.0 - 50.0 / 2.0)
    );
}

#[test]
fn adopt_user_nodes_calculates_position_absolute_with_node_extent() {
    let mut opts = default_adopt_opts();
    opts.node_extent = [[0.0, 0.0], [100.0, 100.0]];
    let lookup = setup(&[node("1", 500.0, 500.0, 50.0, 25.0)], opts);
    assert_eq!(
        lookup["1"].internals.position_absolute,
        XYPosition::new(100.0 - 50.0, 100.0 - 25.0)
    );
}

#[test]
fn adopt_user_nodes_calculates_position_absolute_for_sub_flow() {
    let parent = node("1", 100.0, 100.0, 100.0, 50.0);
    let mut child = node("2", 0.0, 0.0, 100.0, 50.0);
    child.parent_id = Some("1".to_string());
    child.data = json!({ "label": "child" });

    let lookup = setup(&[parent, child], default_adopt_opts());
    assert_eq!(lookup.len(), 2);
    assert_eq!(
        lookup["2"].internals.position_absolute,
        XYPosition::new(100.0, 100.0)
    );
}

#[test]
fn adopt_user_nodes_calculates_position_absolute_for_sub_flow_with_node_origin() {
    let mut opts = default_adopt_opts();
    opts.node_origin = [0.5, 0.5];
    let parent = node("1", 100.0, 100.0, 100.0, 50.0);
    let mut child = node("2", 0.0, 0.0, 100.0, 50.0);
    child.parent_id = Some("1".to_string());

    let lookup = setup(&[parent, child], opts);
    let expected_parent = XYPosition::new(100.0 - 100.0 * 0.5, 100.0 - 50.0 * 0.5);
    assert_eq!(lookup["1"].internals.position_absolute, expected_parent);
    assert_eq!(
        lookup["2"].internals.position_absolute,
        XYPosition::new(
            0.0 - 100.0 * 0.5 + expected_parent.x,
            0.0 - 50.0 * 0.5 + expected_parent.y
        )
    );
}

#[test]
fn adopt_user_nodes_calculates_position_absolute_for_sub_flow_with_node_extent() {
    let mut opts = default_adopt_opts();
    opts.node_extent = [[0.0, 0.0], [200.0, 200.0]];
    let a = node("a", 500.0, 500.0, 100.0, 50.0);
    let b = node("b", 0.0, 0.0, 100.0, 50.0);
    let mut c = node("c", 1000.0, 1000.0, 100.0, 50.0);
    c.parent_id = Some("a".to_string());

    let lookup = setup(&[a, b, c], opts);
    assert_eq!(
        lookup["a"].internals.position_absolute,
        XYPosition::new(200.0 - 100.0, 200.0 - 50.0)
    );
    assert_eq!(
        lookup["b"].internals.position_absolute,
        XYPosition::new(0.0, 0.0)
    );
    assert_eq!(
        lookup["c"].internals.position_absolute,
        XYPosition::new(200.0 - 100.0, 200.0 - 50.0)
    );
}

#[test]
fn adopt_user_nodes_clears_is_parent_when_children_detach_and_resets_measured_when_changed() {
    let mut store = FlowStore::new();
    let parent = node("p", 0.0, 0.0, 200.0, 200.0);
    let mut child = node("c", 10.0, 10.0, 50.0, 50.0);
    child.parent_id = Some("p".to_string());

    store.set_nodes(&[parent.clone(), child]);
    assert!(store.node_lookup["p"].internals.is_parent);

    // Detach child without changing parent node itself
    store.set_nodes(std::slice::from_ref(&parent));
    assert!(!store.node_lookup["p"].internals.is_parent);

    // Changed user node omitting `measured` resets internal `measured`
    let mut updated_parent = parent;
    updated_parent.data = json!({ "label": "updated" });
    updated_parent.measured = None;
    store.set_nodes(&[updated_parent]);
    assert_eq!(store.node_lookup["p"].measured.width, None);
    assert_eq!(store.node_lookup["p"].measured.height, None);
    assert!(!store.nodes_initialized);
}

#[test]
fn adopt_user_nodes_preserves_auto_z_index_across_repeated_calls() {
    let mut store = FlowStore::new();
    store.options.z_index_mode = ZIndexMode::Auto;
    let parent = node("p", 0.0, 0.0, 200.0, 200.0);
    let mut child = node("c", 10.0, 10.0, 50.0, 50.0);
    child.parent_id = Some("p".to_string());

    store.set_nodes(&[parent.clone(), child.clone()]);
    let z_first = store.node_lookup["p"].internals.z;
    assert_eq!(z_first, 10.0);

    store.set_nodes(&[parent, child]);
    assert_eq!(store.node_lookup["p"].internals.z, 10.0);
    assert_eq!(store.node_lookup["c"].internals.z, 11.0);
}

#[test]
fn adopt_user_nodes_manual_z_index_does_not_elevate_selected() {
    let mut opts = default_adopt_opts();
    opts.z_index_mode = ZIndexMode::Manual;
    let mut selected = node("s", 0.0, 0.0, 50.0, 50.0);
    selected.selected = Some(true);
    selected.z_index = Some(5.0);

    let lookup = setup(&[selected], opts);
    assert_eq!(lookup["s"].internals.z, 5.0);
}

#[test]
fn update_node_measurement_does_not_panic_when_parent_is_absent_from_lookup() {
    let mut store = FlowStore::new();
    let parent = node("parent", 0.0, 0.0, 200.0, 200.0);
    let mut child = node("child", 0.0, 0.0, 50.0, 50.0);
    child.parent_id = Some("parent".to_string());
    child.extent = Some(NodeExtent::Parent);

    store.set_nodes(&[parent, child]);
    store.node_lookup.shift_remove("parent");

    let changes = store.update_node_measurement("child", Dimensions::new(60.0, 60.0), None, true);
    assert_eq!(changes.len(), 1);
}

#[test]
fn panzoom_sample_transition_at_supports_linear_and_smooth_paths_and_sync_viewport() {
    let mut pz = PanZoomEngine::new(
        Viewport {
            x: 0.0,
            y: 0.0,
            zoom: 1.0,
        },
        0.5,
        4.0,
        INFINITE_EXTENT,
        Dimensions::new(800.0, 600.0),
    );
    let target = Viewport {
        x: -400.0,
        y: -200.0,
        zoom: 2.0,
    };

    // Linear interpolation
    assert!(pz
        .start_transition(target, 300.0, ViewportInterpolate::Linear, 0.0)
        .is_none());
    let mid_lin = pz.sample_transition_at(0.5).expect("linear sample");
    assert!((mid_lin.x - -200.0).abs() < 1e-6);
    assert!((mid_lin.y - -100.0).abs() < 1e-6);
    assert!((mid_lin.zoom - 1.5).abs() < 1e-6);
    let final_lin = pz.finish_transition().expect("linear finish");
    assert_eq!(final_lin, target);

    // Smooth (van Wijk & Nuij) interpolation
    pz.set_viewport(Viewport {
        x: 0.0,
        y: 0.0,
        zoom: 1.0,
    });
    assert!(pz
        .start_transition(target, 300.0, ViewportInterpolate::Smooth, 0.0)
        .is_none());
    let mid_smooth = pz.sample_transition_at(0.5).expect("smooth sample");
    assert!(mid_smooth.zoom.is_finite());
    assert!(pz.is_transitioning());

    // sync_viewport cancels running transition and snaps silently
    assert!(pz.sync_viewport(Viewport {
        x: 12.0,
        y: 34.0,
        zoom: 1.25
    }));
    assert!(!pz.is_transitioning());
    assert_eq!(
        pz.viewport,
        Viewport {
            x: 12.0,
            y: 34.0,
            zoom: 1.25
        }
    );
}

#[test]
fn error_messages_cover_001_through_016() {
    assert!(error_messages::error001("react").contains("ReactFlowProvider"));
    assert!(error_messages::error001("svelte").contains("SvelteFlowProvider"));
    assert!(!error_messages::error002().is_empty());
    assert!(error_messages::error003("foo").contains("foo"));
    assert!(!error_messages::error004().is_empty());
    assert!(!error_messages::error005().is_empty());
    assert!(!error_messages::error006().is_empty());
    assert!(error_messages::error007("e1").contains("e1"));
    assert!(error_messages::error008(HandleType::Source, "e1", Some("s1"), None).contains("s1"));
    assert!(error_messages::error009("bar").contains("bar"));
    assert!(!error_messages::error010().is_empty());
    assert!(error_messages::error011("baz").contains("baz"));
    assert!(error_messages::error012("n1").contains("n1"));
    assert!(error_messages::error013("react").contains("@xyflow/react"));
    assert!(!error_messages::error014().is_empty());
    assert!(!error_messages::error015().is_empty());
    assert!(error_messages::error016("e2").contains("e2"));
}
