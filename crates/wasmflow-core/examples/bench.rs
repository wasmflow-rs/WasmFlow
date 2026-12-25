//! Native Rust core benchmark for WasmFlow.
//!
//! Run with:
//! `cargo run --release --offline -p wasmflow-core --example bench`

use std::hint::black_box;
use std::time::Instant;
use wasmflow_core::{
    compute_minimap_layout, get_bezier_path, get_smooth_step_path, Dimensions, Edge, FlowStore,
    HandleType, MeasuredDimensions, Node, NodeHandle, Position, SmoothStepParams, Viewport,
    XYPosition,
};

const NODE_SIZES: [usize; 3] = [1_000, 5_000, 10_000];
const FRAMES: usize = 60;
const VIEWPORT_W: f64 = 1280.0;
const VIEWPORT_H: f64 = 720.0;
const MINIMAP_W: f64 = 200.0;
const MINIMAP_H: f64 = 150.0;
const MINIMAP_OFFSET_SCALE: f64 = 5.0;
const SPACING_X: f64 = 240.0;
const SPACING_Y: f64 = 140.0;
const NODE_W: f64 = 180.0;
const NODE_H: f64 = 72.0;
const PARENT_W: f64 = 220.0;
const PARENT_H: f64 = 120.0;
const CHILD_W: f64 = 160.0;
const CHILD_H: f64 = 56.0;

#[derive(Clone, Copy)]
struct EdgeEndpoints {
    source_x: f64,
    source_y: f64,
    source_position: Position,
    target_x: f64,
    target_y: f64,
    target_position: Position,
}

struct GraphFixture {
    nodes: Vec<Node>,
    edges: Vec<Edge>,
    subflow_children: usize,
    total_w: f64,
    total_h: f64,
}

struct BenchRow {
    node_count: usize,
    edge_count: usize,
    subflow_children: usize,
    adopt_ms: f64,
    cull_avg_ms: f64,
    cull_p50_ms: f64,
    cull_p95_ms: f64,
    avg_visible_nodes: f64,
    avg_visible_edges: f64,
    bezier_ms: f64,
    smooth_step_ms: f64,
    minimap_ms: f64,
}

fn default_handles(width: f64, height: f64) -> Vec<NodeHandle> {
    vec![
        NodeHandle {
            id: Some("t".to_string()),
            x: width * 0.5,
            y: 0.0,
            position: Position::Top,
            handle_type: HandleType::Target,
            width: Some(8.0),
            height: Some(8.0),
        },
        NodeHandle {
            id: Some("s".to_string()),
            x: width * 0.5,
            y: height,
            position: Position::Bottom,
            handle_type: HandleType::Source,
            width: Some(8.0),
            height: Some(8.0),
        },
    ]
}

fn build_graph(node_count: usize) -> GraphFixture {
    let cols = (node_count as f64).sqrt().ceil() as usize;
    let rows = node_count.div_ceil(cols);
    let mut nodes = Vec::with_capacity(node_count);
    let mut subflow_children = 0usize;

    for i in 0..node_count {
        let is_parent = i % 10 == 0 && i + 9 < node_count;
        let is_child = i % 10 == 9;
        let (width, height, position, parent_id) = if is_child {
            subflow_children += 1;
            let parent_idx = (i / 10) * 10;
            (
                CHILD_W,
                CHILD_H,
                XYPosition::new(20.0, 32.0),
                Some(format!("node-{parent_idx}")),
            )
        } else {
            let col = i % cols;
            let row = i / cols;
            let (w, h) = if is_parent {
                (PARENT_W, PARENT_H)
            } else {
                (NODE_W, NODE_H)
            };
            (
                w,
                h,
                XYPosition::new(col as f64 * SPACING_X, row as f64 * SPACING_Y),
                None,
            )
        };

        nodes.push(Node {
            id: format!("node-{i}"),
            node_type: Some(if is_parent { "group" } else { "default" }.to_string()),
            position,
            width: Some(width),
            height: Some(height),
            measured: Some(MeasuredDimensions {
                width: Some(width),
                height: Some(height),
            }),
            parent_id,
            handles: Some(default_handles(width, height)),
            ..Node::default()
        });
    }

    let target_edges = (node_count * 3) / 2;
    let mut edges = Vec::with_capacity(target_edges);

    for i in 0..node_count {
        if edges.len() >= target_edges {
            break;
        }
        let col = i % cols;
        if col + 1 < cols && i + 1 < node_count {
            let idx = edges.len();
            edges.push(Edge {
                id: format!("edge-{idx}"),
                edge_type: Some(if idx % 2 == 0 {
                    "default".to_string()
                } else {
                    "smoothstep".to_string()
                }),
                source: format!("node-{i}"),
                target: format!("node-{}", i + 1),
                source_handle: Some("s".to_string()),
                target_handle: Some("t".to_string()),
                ..Edge::default()
            });
        }
    }

    for i in 0..node_count {
        if edges.len() >= target_edges {
            break;
        }
        if i + cols < node_count {
            let idx = edges.len();
            edges.push(Edge {
                id: format!("edge-{idx}"),
                edge_type: Some(if idx % 2 == 0 {
                    "default".to_string()
                } else {
                    "smoothstep".to_string()
                }),
                source: format!("node-{i}"),
                target: format!("node-{}", i + cols),
                source_handle: Some("s".to_string()),
                target_handle: Some("t".to_string()),
                ..Edge::default()
            });
        }
    }

    let mut k = 0usize;
    while edges.len() < target_edges {
        let src = k % node_count;
        let mut tgt = (k * 7 + 13) % node_count;
        if src == tgt {
            tgt = (tgt + 1) % node_count;
        }
        let idx = edges.len();
        edges.push(Edge {
            id: format!("edge-{idx}"),
            edge_type: Some(if idx % 2 == 0 {
                "default".to_string()
            } else {
                "smoothstep".to_string()
            }),
            source: format!("node-{src}"),
            target: format!("node-{tgt}"),
            source_handle: Some("s".to_string()),
            target_handle: Some("t".to_string()),
            ..Edge::default()
        });
        k += 1;
    }

    GraphFixture {
        nodes,
        edges,
        subflow_children,
        total_w: cols as f64 * SPACING_X,
        total_h: rows as f64 * SPACING_Y,
    }
}

fn build_pan_viewports(total_w: f64, total_h: f64) -> Vec<Viewport> {
    let mut viewports = Vec::with_capacity(FRAMES);
    for frame in 0..FRAMES {
        let t = frame as f64 / FRAMES as f64;
        let angle = t * std::f64::consts::TAU;
        let zoom = 1.0 + 0.25 * angle.sin();
        let center_x = total_w * (0.5 + 0.35 * angle.sin());
        let center_y = total_h * (0.5 + 0.35 * (angle * 2.0).sin());
        viewports.push(Viewport {
            x: VIEWPORT_W * 0.5 - center_x * zoom,
            y: VIEWPORT_H * 0.5 - center_y * zoom,
            zoom,
        });
    }
    viewports
}

fn build_edge_endpoints(store: &FlowStore, edges: &[Edge]) -> Vec<EdgeEndpoints> {
    let mut endpoints = Vec::with_capacity(edges.len());
    for edge in edges {
        let (Some(src), Some(tgt)) = (
            store.node_lookup.get(&edge.source),
            store.node_lookup.get(&edge.target),
        ) else {
            continue;
        };
        let src_dims = src.dimensions();
        let tgt_dims = tgt.dimensions();
        let src_pos = src.internals.position_absolute;
        let tgt_pos = tgt.internals.position_absolute;
        let dx = (tgt_pos.x - src_pos.x).abs();
        let dy = (tgt_pos.y - src_pos.y).abs();
        let horizontal = dx > dy;
        let (source_x, source_y, source_position, target_x, target_y, target_position) =
            if horizontal {
                (
                    src_pos.x + src_dims.width,
                    src_pos.y + src_dims.height * 0.5,
                    Position::Right,
                    tgt_pos.x,
                    tgt_pos.y + tgt_dims.height * 0.5,
                    Position::Left,
                )
            } else {
                (
                    src_pos.x + src_dims.width * 0.5,
                    src_pos.y + src_dims.height,
                    Position::Bottom,
                    tgt_pos.x + tgt_dims.width * 0.5,
                    tgt_pos.y,
                    Position::Top,
                )
            };
        endpoints.push(EdgeEndpoints {
            source_x,
            source_y,
            source_position,
            target_x,
            target_y,
            target_position,
        });
    }
    endpoints
}

fn percentile(sorted: &[f64], p: f64) -> f64 {
    if sorted.is_empty() {
        return 0.0;
    }
    let idx = ((sorted.len() - 1) as f64 * p).round() as usize;
    sorted[idx.min(sorted.len() - 1)]
}

fn run_bench(node_count: usize) -> BenchRow {
    let fixture = build_graph(node_count);
    let viewports = build_pan_viewports(fixture.total_w, fixture.total_h);
    let viewport_size = Dimensions::new(VIEWPORT_W, VIEWPORT_H);
    let minimap_size = Dimensions::new(MINIMAP_W, MINIMAP_H);

    // Warmup adopt
    let mut warmup_store = FlowStore::new();
    let _ = black_box(warmup_store.set_nodes(&fixture.nodes));
    warmup_store.set_edges(&fixture.edges);

    let adopt_iters = if node_count >= 10_000 { 3 } else { 5 };
    let mut adopt_total_ms = 0.0;
    let mut store = FlowStore::new();
    for _ in 0..adopt_iters {
        let mut s = FlowStore::new();
        let t0 = Instant::now();
        let res = black_box(s.set_nodes(&fixture.nodes));
        s.set_edges(&fixture.edges);
        adopt_total_ms += t0.elapsed().as_secs_f64() * 1000.0;
        let _ = black_box(res);
        store = s;
    }
    let adopt_ms = adopt_total_ms / adopt_iters as f64;

    // Warmup viewport culling
    for vp in viewports.iter().take(5) {
        let t = vp.to_transform();
        black_box(store.visible_node_ids(viewport_size, t, true));
        black_box(store.visible_edge_ids(viewport_size, t, true));
    }

    let mut cull_samples = Vec::with_capacity(FRAMES);
    let mut vis_node_sum = 0usize;
    let mut vis_edge_sum = 0usize;
    for vp in &viewports {
        let t = vp.to_transform();
        let t0 = Instant::now();
        let vis_nodes = store.visible_node_ids(viewport_size, t, true);
        let vis_edges = store.visible_edge_ids(viewport_size, t, true);
        cull_samples.push(t0.elapsed().as_secs_f64() * 1000.0);
        vis_node_sum += vis_nodes.len();
        vis_edge_sum += vis_edges.len();
        black_box((vis_nodes, vis_edges));
    }
    let cull_avg_ms = cull_samples.iter().sum::<f64>() / cull_samples.len() as f64;
    cull_samples.sort_by(f64::total_cmp);
    let cull_p50_ms = percentile(&cull_samples, 0.50);
    let cull_p95_ms = percentile(&cull_samples, 0.95);

    let endpoints = build_edge_endpoints(&store, &fixture.edges);
    let path_iters = if node_count >= 10_000 { 3 } else { 5 };

    // Warmup edge paths
    for ep in &endpoints {
        black_box(get_bezier_path(
            ep.source_x,
            ep.source_y,
            ep.source_position,
            ep.target_x,
            ep.target_y,
            ep.target_position,
            0.25,
        ));
        black_box(get_smooth_step_path(SmoothStepParams {
            source_x: ep.source_x,
            source_y: ep.source_y,
            source_position: ep.source_position,
            target_x: ep.target_x,
            target_y: ep.target_y,
            target_position: ep.target_position,
            border_radius: 5.0,
            offset: 20.0,
            step_position: 0.5,
            center_x: None,
            center_y: None,
        }));
    }

    let t0 = Instant::now();
    for _ in 0..path_iters {
        let mut total_len = 0usize;
        for ep in &endpoints {
            let res = get_bezier_path(
                ep.source_x,
                ep.source_y,
                ep.source_position,
                ep.target_x,
                ep.target_y,
                ep.target_position,
                0.25,
            );
            total_len += res.path.len();
        }
        black_box(total_len);
    }
    let bezier_ms = (t0.elapsed().as_secs_f64() * 1000.0) / path_iters as f64;

    let t0 = Instant::now();
    for _ in 0..path_iters {
        let mut total_len = 0usize;
        for ep in &endpoints {
            let res = get_smooth_step_path(SmoothStepParams {
                source_x: ep.source_x,
                source_y: ep.source_y,
                source_position: ep.source_position,
                target_x: ep.target_x,
                target_y: ep.target_y,
                target_position: ep.target_position,
                border_radius: 5.0,
                offset: 20.0,
                step_position: 0.5,
                center_x: None,
                center_y: None,
            });
            total_len += res.path.len();
        }
        black_box(total_len);
    }
    let smooth_step_ms = (t0.elapsed().as_secs_f64() * 1000.0) / path_iters as f64;

    let minimap_iters = if node_count >= 10_000 { 5 } else { 10 };
    let vp0 = viewports[0].to_transform();
    black_box(compute_minimap_layout(
        &store,
        vp0,
        viewport_size,
        minimap_size,
        MINIMAP_OFFSET_SCALE,
    ));

    let t0 = Instant::now();
    for i in 0..minimap_iters {
        let vp = viewports[i % viewports.len()].to_transform();
        black_box(compute_minimap_layout(
            &store,
            vp,
            viewport_size,
            minimap_size,
            MINIMAP_OFFSET_SCALE,
        ));
    }
    let minimap_ms = (t0.elapsed().as_secs_f64() * 1000.0) / minimap_iters as f64;

    BenchRow {
        node_count,
        edge_count: fixture.edges.len(),
        subflow_children: fixture.subflow_children,
        adopt_ms,
        cull_avg_ms,
        cull_p50_ms,
        cull_p95_ms,
        avg_visible_nodes: vis_node_sum as f64 / FRAMES as f64,
        avg_visible_edges: vis_edge_sum as f64 / FRAMES as f64,
        bezier_ms,
        smooth_step_ms,
        minimap_ms,
    }
}

fn main() {
    let rows: Vec<BenchRow> = NODE_SIZES.iter().map(|&n| run_bench(n)).collect();

    println!("# WasmFlow Native Rust Core Benchmark (`wasmflow-core`)");
    println!();
    println!(
        "Workload: grid nodes (1.5x edges, 10% subflow children), {FRAMES} pan/zoom frames ({VIEWPORT_W:.0}x{VIEWPORT_H:.0}), minimap {MINIMAP_W:.0}x{MINIMAP_H:.0}."
    );
    println!();
    println!(
        "| Nodes | Edges | Subflow Children | Adopt + SpatialGrid (ms) | Cull avg / p50 / p95 (ms) | Avg Visible (N / E) | Batch Bezier (ms) | Batch SmoothStep (ms) | MiniMap Layout (ms) |"
    );
    println!("| ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |");
    for r in rows {
        println!(
            "| {} | {} | {} | {:.3} | {:.3} / {:.3} / {:.3} | {:.1} / {:.1} | {:.3} | {:.3} | {:.3} |",
            r.node_count,
            r.edge_count,
            r.subflow_children,
            r.adopt_ms,
            r.cull_avg_ms,
            r.cull_p50_ms,
            r.cull_p95_ms,
            r.avg_visible_nodes,
            r.avg_visible_edges,
            r.bezier_ms,
            r.smooth_step_ms,
            r.minimap_ms,
        );
    }
}
