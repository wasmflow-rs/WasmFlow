use indexmap::IndexMap;
use rustc_hash::FxHashMap;
use serde_json::json;
use wasmflow_core::*;

fn base_node(id: &str, parent_id: Option<&str>) -> Node {
    Node {
        id: id.to_string(),
        position: XYPosition::new(0.0, 0.0),
        parent_id: parent_id.map(str::to_string),
        ..Node::default()
    }
}

fn measured_node(id: &str, x: f64, y: f64, parent_id: Option<&str>) -> Node {
    Node {
        id: id.to_string(),
        position: XYPosition::new(x, y),
        data: json!({ "label": "node" }),
        measured: Some(MeasuredDimensions {
            width: Some(100.0),
            height: Some(50.0),
        }),
        parent_id: parent_id.map(str::to_string),
        ..Node::default()
    }
}

fn edge(id: &str, source: &str, target: &str) -> Edge {
    Edge {
        id: id.to_string(),
        source: source.to_string(),
        target: target.to_string(),
        ..Edge::default()
    }
}

#[test]
fn get_elements_to_remove_removes_full_subtree_in_input_order() {
    let parent = base_node("parent", None);
    let child = base_node("child", Some("parent"));
    let grandchild = base_node("grandchild", Some("child"));
    let e = edge("child-grandchild", "child", "grandchild");

    for nodes in [
        vec![parent.clone(), grandchild.clone(), child.clone()],
        vec![child, parent, grandchild],
    ] {
        let expected_ids: Vec<&str> = nodes.iter().map(|n| n.id.as_str()).collect();
        let (del_nodes, del_edges) = get_elements_to_remove(
            &["parent".to_string()],
            &[],
            &nodes,
            std::slice::from_ref(&e),
        );
        let actual_ids: Vec<&str> = del_nodes.iter().map(|n| n.id.as_str()).collect();
        assert_eq!(actual_ids, expected_ids);
        assert_eq!(del_edges, vec![e.clone()]);
    }
}

#[test]
fn get_elements_to_remove_preserves_protected_subtrees_and_allows_explicit_descendants() {
    let parent = base_node("parent", None);
    let mut child = base_node("child", Some("parent"));
    child.deletable = Some(false);
    let grandchild = base_node("grandchild", Some("child"));
    let e = edge("child-grandchild", "child", "grandchild");
    let nodes = vec![grandchild, child, parent];

    let (del_nodes, del_edges) = get_elements_to_remove(
        &["parent".to_string()],
        &[],
        &nodes,
        std::slice::from_ref(&e),
    );
    assert_eq!(
        del_nodes.iter().map(|n| n.id.as_str()).collect::<Vec<_>>(),
        vec!["parent"]
    );
    assert!(del_edges.is_empty());

    let (explicit_nodes, explicit_edges) = get_elements_to_remove(
        &["parent".to_string(), "grandchild".to_string()],
        &[],
        &nodes,
        std::slice::from_ref(&e),
    );
    assert_eq!(
        explicit_nodes
            .iter()
            .map(|n| n.id.as_str())
            .collect::<Vec<_>>(),
        vec!["grandchild", "parent"]
    );
    assert_eq!(explicit_edges, vec![e]);
}

#[test]
fn fit_view_fits_given_nodes_and_noops_for_empty_missing_or_hidden() {
    let mut store = FlowStore::new();
    let a = measured_node("a", 0.0, 0.0, None);
    let b = measured_node("b", 400.0, 300.0, None);
    let mut hidden = measured_node("hidden", 800.0, 600.0, None);
    hidden.hidden = Some(true);
    store.set_nodes(&[a, b, hidden]);
    let vp_size = Dimensions::new(1000.0, 800.0);

    let fit_a = store.compute_fit_view_viewport(
        vp_size,
        &FitViewOptions {
            node_ids: Some(vec!["a".to_string()]),
            ..FitViewOptions::default()
        },
    );
    assert!(fit_a.is_some());

    for node_ids in [
        vec![],
        vec!["missing".to_string()],
        vec!["hidden".to_string()],
    ] {
        let res = store.compute_fit_view_viewport(
            vp_size,
            &FitViewOptions {
                node_ids: Some(node_ids),
                ..FitViewOptions::default()
            },
        );
        assert!(res.is_none());
    }

    let fit_hidden_included = store.compute_fit_view_viewport(
        vp_size,
        &FitViewOptions {
            node_ids: Some(vec!["hidden".to_string()]),
            include_hidden_nodes: true,
            ..FitViewOptions::default()
        },
    );
    assert!(fit_hidden_included.is_some());
}

#[test]
fn graph_helpers_incomers_and_outgoers() {
    let nodes = vec![
        base_node("1", None),
        base_node("2", None),
        base_node("3", None),
        base_node("4", None),
    ];
    let edges = vec![
        edge("e1-2", "1", "2"),
        edge("e1-3", "1", "3"),
        edge("e2-3", "2", "3"),
    ];

    assert_eq!(
        get_outgoers("1", &nodes, &edges)
            .iter()
            .map(|n| n.id.as_str())
            .collect::<Vec<_>>(),
        vec!["2", "3"]
    );
    assert!(get_outgoers("3", &nodes, &edges).is_empty());

    assert_eq!(
        get_incomers("3", &nodes, &edges)
            .iter()
            .map(|n| n.id.as_str())
            .collect::<Vec<_>>(),
        vec!["1", "2"]
    );
    assert!(get_incomers("1", &nodes, &edges).is_empty());
}

#[test]
fn get_nodes_bounds_handles_single_negative_multiple_subflows_and_unresolvable() {
    let cases: Vec<(&str, Vec<Node>, Rect)> = vec![
        (
            "single",
            vec![measured_node("1", 10.0, 10.0, None)],
            Rect::new(10.0, 10.0, 100.0, 50.0),
        ),
        (
            "negative",
            vec![measured_node("1", -10.0, -10.0, None)],
            Rect::new(-10.0, -10.0, 100.0, 50.0),
        ),
        (
            "multiple",
            vec![
                measured_node("1", -10.0, 10.0, None),
                measured_node("2", 100.0, 100.0, None),
            ],
            Rect::new(-10.0, 10.0, 210.0, 140.0),
        ),
        (
            "with_children",
            vec![
                measured_node("1", 10.0, 10.0, None),
                measured_node("2", 200.0, 100.0, Some("1")),
                measured_node("3", 0.0, 200.0, Some("1")),
            ],
            Rect::new(10.0, 10.0, 300.0, 250.0),
        ),
    ];

    for (name, nodes, expected) in cases {
        let mut lookup = IndexMap::new();
        let mut parents = FxHashMap::default();
        adopt_user_nodes(
            &nodes,
            &mut lookup,
            &mut parents,
            AdoptOptions {
                node_origin: [0.0, 0.0],
                node_extent: INFINITE_EXTENT,
                elevate_nodes_on_select: true,
                z_index_mode: ZIndexMode::Basic,
            },
        );
        assert_eq!(
            get_nodes_bounds(&nodes, [0.0, 0.0], Some(&lookup)),
            expected,
            "{name}"
        );
    }

    let child_only_nodes = vec![
        measured_node("1", 10.0, 10.0, None),
        measured_node("2", 20.0, 20.0, Some("1")),
        measured_node("3", 20.0, 200.0, Some("1")),
    ];
    let mut lookup = IndexMap::new();
    let mut parents = FxHashMap::default();
    adopt_user_nodes(
        &child_only_nodes,
        &mut lookup,
        &mut parents,
        AdoptOptions {
            node_origin: [0.0, 0.0],
            node_extent: INFINITE_EXTENT,
            elevate_nodes_on_select: true,
            z_index_mode: ZIndexMode::Basic,
        },
    );
    assert_eq!(
        get_nodes_bounds(&child_only_nodes[1..], [0.0, 0.0], Some(&lookup)),
        Rect::new(30.0, 30.0, 100.0, 230.0)
    );
    let missing = vec![
        measured_node("1", 100.0, 100.0, None),
        measured_node("2", 0.0, 0.0, None),
    ];
    let mut lookup2 = IndexMap::new();
    adopt_user_nodes(
        &missing[..1],
        &mut lookup2,
        &mut parents,
        AdoptOptions {
            node_origin: [0.0, 0.0],
            node_extent: INFINITE_EXTENT,
            elevate_nodes_on_select: true,
            z_index_mode: ZIndexMode::Basic,
        },
    );
    assert_eq!(
        get_nodes_bounds(&missing, [0.0, 0.0], Some(&lookup2)),
        Rect::new(100.0, 100.0, 100.0, 50.0)
    );
}

#[test]
fn calculate_node_position_clamps_child_to_unmeasured_parent_with_initial_size() {
    let parent = Node {
        id: "parent".to_string(),
        position: XYPosition::new(0.0, 0.0),
        initial_width: Some(200.0),
        initial_height: Some(100.0),
        ..Node::default()
    };
    let child = Node {
        id: "child".to_string(),
        position: XYPosition::new(0.0, 0.0),
        measured: Some(MeasuredDimensions {
            width: Some(50.0),
            height: Some(50.0),
        }),
        parent_id: Some("parent".to_string()),
        extent: Some(NodeExtent::Parent),
        ..Node::default()
    };

    let mut lookup = IndexMap::new();
    let mut parents = FxHashMap::default();
    adopt_user_nodes(
        &[parent, child],
        &mut lookup,
        &mut parents,
        AdoptOptions {
            node_origin: [0.0, 0.0],
            node_extent: INFINITE_EXTENT,
            elevate_nodes_on_select: true,
            z_index_mode: ZIndexMode::Basic,
        },
    );

    let (_, pos_abs, _) = calculate_node_position(
        "child",
        XYPosition::new(500.0, 500.0),
        &lookup,
        [0.0, 0.0],
        None,
    )
    .expect("position");
    assert_eq!(pos_abs, XYPosition::new(150.0, 50.0));
}
