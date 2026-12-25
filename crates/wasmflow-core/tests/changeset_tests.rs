use serde_json::json;
use wasmflow_core::*;

fn sample_nodes() -> Vec<Node> {
    vec![
        Node {
            id: "1".to_string(),
            node_type: Some("input".to_string()),
            data: json!({ "label": "Node 1" }),
            position: XYPosition::new(250.0, 5.0),
            ..Node::default()
        },
        Node {
            id: "2".to_string(),
            data: json!({ "label": "Node 2" }),
            position: XYPosition::new(100.0, 100.0),
            ..Node::default()
        },
        Node {
            id: "3".to_string(),
            data: json!({ "label": "Node 3" }),
            position: XYPosition::new(400.0, 100.0),
            ..Node::default()
        },
        Node {
            id: "4".to_string(),
            data: json!({ "label": "Node 4" }),
            position: XYPosition::new(400.0, 200.0),
            ..Node::default()
        },
    ]
}

fn sample_edges() -> Vec<Edge> {
    vec![
        Edge {
            id: "e1-2".to_string(),
            source: "1".to_string(),
            target: "2".to_string(),
            animated: Some(true),
            ..Edge::default()
        },
        Edge {
            id: "e1-3".to_string(),
            source: "1".to_string(),
            target: "3".to_string(),
            ..Edge::default()
        },
        Edge {
            id: "e2-3".to_string(),
            source: "2".to_string(),
            target: "3".to_string(),
            ..Edge::default()
        },
    ]
}

#[test]
fn changeset_adds_single_and_multiple_elements() {
    let nodes = sample_nodes();
    let edges = sample_edges();

    assert_eq!(
        NodeChangeset::from_changes([NodeChange::add(nodes[0].clone())]).apply_to(&[]),
        vec![nodes[0].clone()]
    );
    assert_eq!(
        EdgeChangeset::from_changes([EdgeChange::add(edges[0].clone())]).apply_to(&[]),
        vec![edges[0].clone()]
    );

    assert_eq!(
        NodeChangeset::from_changes([
            NodeChange::add(nodes[0].clone()),
            NodeChange::add(nodes[1].clone()),
        ])
        .apply_to(&[])
        .len(),
        2
    );
    assert_eq!(
        EdgeChangeset::from_changes([
            EdgeChange::add(edges[0].clone()),
            EdgeChange::add(edges[1].clone()),
        ])
        .apply_to(&[])
        .len(),
        2
    );
}

#[test]
fn changeset_removes_without_mutating_input() {
    let nodes = sample_nodes();
    let edges = sample_edges();

    assert_eq!(
        NodeChangeset::from_changes([NodeChange::remove("1")])
            .apply_to(&nodes)
            .len(),
        nodes.len() - 1
    );
    assert_eq!(nodes.len(), 4);

    assert_eq!(
        EdgeChangeset::from_changes([EdgeChange::remove("e1-2")])
            .apply_to(&edges)
            .len(),
        edges.len() - 1
    );
    assert_eq!(edges.len(), 3);

    assert_eq!(
        NodeChangeset::from_changes([NodeChange::remove("1"), NodeChange::remove("2")])
            .apply_to(&nodes)
            .len(),
        2
    );
    assert_eq!(
        EdgeChangeset::from_changes([EdgeChange::remove("e1-2"), EdgeChange::remove("e1-3")])
            .apply_to(&edges)
            .len(),
        1
    );
}

#[test]
fn changeset_selects_and_deselects() {
    let nodes = sample_nodes();
    let edges = sample_edges();

    let sel_nodes = NodeChangeset::from_changes([NodeChange::select("1", true)]).apply_to(&nodes);
    assert_eq!(sel_nodes[0].selected, Some(true));
    let sel_edges =
        EdgeChangeset::from_changes([EdgeChange::select("e1-2", true)]).apply_to(&edges);
    assert_eq!(sel_edges[0].selected, Some(true));

    let all_sel_nodes: Vec<Node> = nodes
        .iter()
        .cloned()
        .map(|mut n| {
            n.selected = Some(true);
            n
        })
        .collect();
    let desel_nodes =
        NodeChangeset::from_changes([NodeChange::select("1", false)]).apply_to(&all_sel_nodes);
    assert_eq!(desel_nodes[0].selected, Some(false));
    assert_eq!(desel_nodes[1].selected, Some(true));

    let all_sel_edges: Vec<Edge> = edges
        .iter()
        .cloned()
        .map(|mut e| {
            e.selected = Some(true);
            e
        })
        .collect();
    let desel_edges =
        EdgeChangeset::from_changes([EdgeChange::select("e1-2", false)]).apply_to(&all_sel_edges);
    assert_eq!(desel_edges[0].selected, Some(false));
    assert_eq!(desel_edges[1].selected, Some(true));
}

#[test]
fn changeset_updates_position_dimensions_and_replace() {
    let nodes = sample_nodes();
    let edges = sample_edges();
    let new_pos = XYPosition::new(100.0, 100.0);
    let dims = Dimensions::new(200.0, 200.0);

    let pos_next =
        NodeChangeset::from_changes([NodeChange::position("1", new_pos)]).apply_to(&nodes);
    assert_eq!(pos_next[0].position, new_pos);

    let dim_next =
        NodeChangeset::from_changes([NodeChange::dimensions("1", dims)]).apply_to(&nodes);
    assert!(nodes[0].measured.is_none());
    assert_eq!(
        dim_next[0].measured,
        Some(MeasuredDimensions {
            width: Some(200.0),
            height: Some(200.0)
        })
    );
    assert!(dim_next[0].width.is_none());
    assert!(dim_next[0].height.is_none());

    let both = NodeChangeset::from_changes([
        NodeChange::position("1", new_pos),
        NodeChange::dimensions("1", dims),
    ])
    .apply_to(&nodes);
    assert_eq!(both[0].position, new_pos);
    assert_eq!(both[0].measured.and_then(|m| m.width), Some(200.0));

    let rep_nodes = NodeChangeset::from_changes([NodeChange::Replace {
        id: nodes[0].id.clone(),
        item: nodes[1].clone(),
    }])
    .apply_to(&nodes);
    assert_eq!(rep_nodes[0], nodes[1]);

    let rep_edges = EdgeChangeset::from_changes([EdgeChange::Replace {
        id: edges[0].id.clone(),
        item: edges[1].clone(),
    }])
    .apply_to(&edges);
    assert_eq!(rep_edges[0], edges[1]);
}

#[test]
fn changeset_supports_remove_get_by_type_iter_and_element_helpers() {
    let nodes = sample_nodes();
    let edges = sample_edges();
    let mut ncs = NodeChangeset::new();
    let add = NodeChange::add(nodes[0].clone());
    let sel = create_selection_change("2", true);
    let pos = NodeChange::position("2", XYPosition::new(10.0, 20.0));
    ncs.add(add.clone());
    ncs.add(sel.clone());
    ncs.add(pos.clone());

    assert_eq!(ncs.get_new_nodes().len(), 1);
    assert_eq!(ncs.get_for_node("2").len(), 2);
    assert_eq!(ncs.get_by_type("add").len(), 1);
    assert_eq!(ncs.get_by_type("position"), vec![pos.clone()]);
    assert_eq!((&ncs).into_iter().count(), 3);

    assert!(ncs.remove(&sel));
    assert_eq!(ncs.get_for_node("2"), std::slice::from_ref(&pos));
    assert!(ncs.remove(&add));
    assert!(ncs.get_new_nodes().is_empty());
    ncs.remove_for_node("2");
    assert!(ncs.is_empty());

    let mut ecs = EdgeChangeset::new();
    let eadd = EdgeChange::add(edges[0].clone());
    let esel = EdgeChange::select("e1-3", true);
    ecs.add(eadd);
    ecs.add(esel.clone());
    assert_eq!(ecs.get_new_edges().len(), 1);
    assert_eq!(ecs.get_for_edge("e1-3"), std::slice::from_ref(&esel));
    assert_eq!(ecs.get_by_type("select"), vec![esel.clone()]);
    assert_eq!(ecs.iter().count(), 2);
    assert!(ecs.remove(&esel));
    ecs.remove_for_edge("e1-2");
    assert!(ecs.is_empty());
}
