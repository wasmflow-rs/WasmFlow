//! Uniform grid spatial index for fast viewport culling, selection, and proximity queries.

use crate::types::Rect;
use rustc_hash::{FxHashMap, FxHashSet};
use smallvec::SmallVec;

/// Default spatial hash cell size in flow units.
pub const DEFAULT_CELL_SIZE: f64 = 256.0;

/// Uniform-grid spatial index mapping 2D grid cells to node IDs.
#[derive(Debug, Clone)]
pub struct SpatialGrid {
    cell_size: f64,
    cells: FxHashMap<(i32, i32), SmallVec<[usize; 8]>>,
    ids: Vec<String>,
    id_to_slot: FxHashMap<String, usize>,
    rects: Vec<Option<Rect>>,
}

impl Default for SpatialGrid {
    fn default() -> Self {
        Self::new(DEFAULT_CELL_SIZE)
    }
}

impl SpatialGrid {
    /// Creates an empty spatial grid with the given cell size.
    #[must_use]
    pub fn new(cell_size: f64) -> Self {
        let size = if cell_size > 0.0 && cell_size.is_finite() {
            cell_size
        } else {
            DEFAULT_CELL_SIZE
        };
        Self {
            cell_size: size,
            cells: FxHashMap::default(),
            ids: Vec::new(),
            id_to_slot: FxHashMap::default(),
            rects: Vec::new(),
        }
    }

    /// Clears all indexed entries.
    pub fn clear(&mut self) {
        self.cells.clear();
        self.ids.clear();
        self.id_to_slot.clear();
        self.rects.clear();
    }

    /// Rebuilds the entire spatial grid from an iterator of `(id, rect)` pairs.
    pub fn rebuild<'a>(&mut self, entries: impl IntoIterator<Item = (&'a str, Rect)>) {
        self.clear();
        for (id, rect) in entries {
            self.upsert(id, rect);
        }
    }

    /// Inserts or updates a node's bounding rectangle in the grid.
    pub fn upsert(&mut self, id: &str, rect: Rect) {
        if let Some(&slot) = self.id_to_slot.get(id) {
            if let Some(prev) = self.rects[slot] {
                if prev == rect {
                    return;
                }
                self.remove_slot_from_cells(slot, prev);
            }
            self.rects[slot] = Some(rect);
            self.insert_slot_into_cells(slot, rect);
            return;
        }

        let slot = self.ids.len();
        self.ids.push(id.to_string());
        self.id_to_slot.insert(id.to_string(), slot);
        self.rects.push(Some(rect));
        self.insert_slot_into_cells(slot, rect);
    }

    /// Removes a node from the grid if present.
    pub fn remove(&mut self, id: &str) {
        let Some(&slot) = self.id_to_slot.get(id) else {
            return;
        };
        if let Some(prev) = self.rects[slot].take() {
            self.remove_slot_from_cells(slot, prev);
        }
    }

    /// Returns all deduplicated node IDs whose indexed bounding rects overlap or share cells with `query`.
    #[must_use]
    pub fn query_rect(&self, query: &Rect) -> Vec<String> {
        let Some((min_cx, min_cy, max_cx, max_cy)) = self.cell_range(*query) else {
            return Vec::new();
        };

        let span = (i64::from(max_cx) - i64::from(min_cx) + 1)
            * (i64::from(max_cy) - i64::from(min_cy) + 1);

        // If the query covers a huge number of cells (e.g. zoomed way out), scanning active slots is faster.
        if span > 1024 || span > self.cells.len() as i64 * 4 {
            let mut result = Vec::new();
            for (slot, rect_opt) in self.rects.iter().enumerate() {
                if let Some(r) = rect_opt {
                    if rects_touch_or_overlap(query, r) {
                        result.push(self.ids[slot].clone());
                    }
                }
            }
            return result;
        }

        let mut seen = FxHashSet::default();
        let mut result = Vec::new();
        for cx in min_cx..=max_cx {
            for cy in min_cy..=max_cy {
                if let Some(bucket) = self.cells.get(&(cx, cy)) {
                    for &slot in bucket {
                        if seen.insert(slot) {
                            if let Some(r) = self.rects[slot] {
                                if rects_touch_or_overlap(query, &r) {
                                    result.push(self.ids[slot].clone());
                                }
                            }
                        }
                    }
                }
            }
        }
        result
    }

    fn cell_range(&self, rect: Rect) -> Option<(i32, i32, i32, i32)> {
        if !rect.x.is_finite()
            || !rect.y.is_finite()
            || !rect.width.is_finite()
            || !rect.height.is_finite()
        {
            return None;
        }
        let max_x = rect.x + rect.width.max(0.0);
        let max_y = rect.y + rect.height.max(0.0);
        let min_cx = clamp_cell((rect.x / self.cell_size).floor());
        let min_cy = clamp_cell((rect.y / self.cell_size).floor());
        let max_cx = clamp_cell((max_x / self.cell_size).floor());
        let max_cy = clamp_cell((max_y / self.cell_size).floor());
        Some((min_cx, min_cy, max_cx, max_cy))
    }

    fn insert_slot_into_cells(&mut self, slot: usize, rect: Rect) {
        let Some((min_cx, min_cy, max_cx, max_cy)) = self.cell_range(rect) else {
            return;
        };
        for cx in min_cx..=max_cx {
            for cy in min_cy..=max_cy {
                self.cells.entry((cx, cy)).or_default().push(slot);
            }
        }
    }

    fn remove_slot_from_cells(&mut self, slot: usize, rect: Rect) {
        let Some((min_cx, min_cy, max_cx, max_cy)) = self.cell_range(rect) else {
            return;
        };
        for cx in min_cx..=max_cx {
            for cy in min_cy..=max_cy {
                let key = (cx, cy);
                let remove_key = if let Some(bucket) = self.cells.get_mut(&key) {
                    if let Some(pos) = bucket.iter().position(|&s| s == slot) {
                        bucket.swap_remove(pos);
                    }
                    bucket.is_empty()
                } else {
                    false
                };
                if remove_key {
                    self.cells.remove(&key);
                }
            }
        }
    }
}

fn clamp_cell(v: f64) -> i32 {
    if v < f64::from(i32::MIN / 2) {
        i32::MIN / 2
    } else if v > f64::from(i32::MAX / 2) {
        i32::MAX / 2
    } else {
        v as i32
    }
}

fn rects_touch_or_overlap(a: &Rect, b: &Rect) -> bool {
    a.x <= b.x + b.width && a.x + a.width >= b.x && a.y <= b.y + b.height && a.y + a.height >= b.y
}
