//! Deterministic SVG edge marker ID generation and deduplication.

use crate::types::{Edge, EdgeMarkerType, MarkerProps, MarkerType};
use rustc_hash::FxHashSet;

fn marker_type_str(mt: MarkerType) -> &'static str {
    match mt {
        MarkerType::Arrow => "arrow",
        MarkerType::ArrowClosed => "arrowclosed",
    }
}

/// Computes the deterministic SVG marker ID matching upstream `getMarkerId`.
#[must_use]
pub fn get_marker_id(marker: Option<&EdgeMarkerType>, flow_id: Option<&str>) -> String {
    let Some(marker) = marker else {
        return String::new();
    };

    match marker {
        EdgeMarkerType::Named(s) => s.clone(),
        EdgeMarkerType::Config(cfg) => {
            let mut entries: Vec<(&str, String)> = Vec::with_capacity(7);
            entries.push(("type", marker_type_str(cfg.marker_type).to_string()));
            if let Some(color) = &cfg.color {
                entries.push(("color", color.clone()));
            }
            if let Some(height) = cfg.height {
                entries.push(("height", format!("{height}")));
            }
            if let Some(units) = &cfg.marker_units {
                entries.push(("markerUnits", units.clone()));
            }
            if let Some(orient) = &cfg.orient {
                entries.push(("orient", orient.clone()));
            }
            if let Some(sw) = cfg.stroke_width {
                entries.push(("strokeWidth", format!("{sw}")));
            }
            if let Some(width) = cfg.width {
                entries.push(("width", format!("{width}")));
            }
            entries.sort_by(|a, b| a.0.cmp(b.0));

            let body = entries
                .into_iter()
                .map(|(k, v)| format!("{k}={v}"))
                .collect::<Vec<_>>()
                .join("&");

            match flow_id.filter(|id| !id.is_empty()) {
                Some(prefix) => format!("{prefix}__{body}"),
                None => body,
            }
        }
    }
}

/// Collects, deduplicates, and sorts marker definitions across all edges.
#[must_use]
pub fn create_marker_ids(
    edges: &[Edge],
    flow_id: Option<&str>,
    default_color: Option<&str>,
    default_marker_start: Option<&EdgeMarkerType>,
    default_marker_end: Option<&EdgeMarkerType>,
) -> Vec<MarkerProps> {
    let mut seen = FxHashSet::default();
    let mut markers = Vec::new();

    for edge in edges {
        let start = edge.marker_start.as_ref().or(default_marker_start);
        let end = edge.marker_end.as_ref().or(default_marker_end);
        for marker in [start, end].into_iter().flatten() {
            if let EdgeMarkerType::Config(cfg) = marker {
                let marker_id = get_marker_id(Some(marker), flow_id);
                if seen.insert(marker_id.clone()) {
                    markers.push(MarkerProps {
                        id: marker_id,
                        marker_type: cfg.marker_type,
                        color: cfg
                            .color
                            .clone()
                            .or_else(|| default_color.map(ToOwned::to_owned)),
                        width: cfg.width,
                        height: cfg.height,
                        marker_units: cfg.marker_units.clone(),
                        orient: cfg.orient.clone(),
                        stroke_width: cfg.stroke_width,
                    });
                }
            }
        }
    }

    markers.sort_by(|a, b| a.id.cmp(&b.id));
    markers
}
