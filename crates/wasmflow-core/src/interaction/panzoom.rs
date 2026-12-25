//! Zero-D3 pan/zoom camera state machine with cubic ease and van Wijk & Nuij zoom transitions.

use crate::geometry::clamp;
use crate::types::{
    CoordinateExtent, Dimensions, PanOnScrollMode, Viewport, ViewportInterpolate, XYPosition,
    INFINITE_EXTENT,
};

/// Active animated viewport transition.
#[derive(Debug, Clone, Copy)]
pub struct ViewportTransition {
    start: Viewport,
    target: Viewport,
    start_time_ms: f64,
    duration_ms: f64,
    interpolate: ViewportInterpolate,
    viewport_width: f64,
    viewport_height: f64,
}

#[derive(Debug, Clone, Copy)]
struct PointerDragState {
    start_screen: XYPosition,
    start_viewport: Viewport,
    threshold_crossed: bool,
}

#[derive(Debug, Clone, Copy)]
struct PinchState {
    start_distance: f64,
    start_zoom: f64,
    start_midpoint: XYPosition,
    start_viewport: Viewport,
}

/// Stateful pan/zoom controller managing constraints, gestures, wheel deltas, and transitions.
#[derive(Debug, Clone)]
pub struct PanZoomEngine {
    /// Current camera viewport.
    pub viewport: Viewport,
    /// Minimum allowed zoom.
    pub min_zoom: f64,
    /// Maximum allowed zoom.
    pub max_zoom: f64,
    /// Translation extent in flow coordinates.
    pub translate_extent: CoordinateExtent,
    /// Container width/height in pixels.
    pub viewport_size: Dimensions,
    pointer_drag: Option<PointerDragState>,
    pinch: Option<PinchState>,
    transition: Option<ViewportTransition>,
}

impl Default for PanZoomEngine {
    fn default() -> Self {
        Self::new(
            Viewport::default(),
            0.5,
            2.0,
            INFINITE_EXTENT,
            Dimensions::new(0.0, 0.0),
        )
    }
}

impl PanZoomEngine {
    /// Constructs a new `PanZoomEngine`.
    #[must_use]
    pub fn new(
        viewport: Viewport,
        min_zoom: f64,
        max_zoom: f64,
        translate_extent: CoordinateExtent,
        viewport_size: Dimensions,
    ) -> Self {
        let mut engine = Self {
            viewport,
            min_zoom,
            max_zoom,
            translate_extent,
            viewport_size,
            pointer_drag: None,
            pinch: None,
            transition: None,
        };
        engine.viewport = engine.constrain_viewport(viewport);
        engine
    }

    /// Updates container dimensions.
    pub fn set_viewport_size(&mut self, width: f64, height: f64) {
        self.viewport_size = Dimensions::new(width, height);
    }

    /// Updates zoom limits and re-constrains current viewport.
    pub fn set_scale_extent(&mut self, min_zoom: f64, max_zoom: f64) {
        self.min_zoom = min_zoom;
        self.max_zoom = max_zoom;
        self.viewport = self.constrain_viewport(self.viewport);
    }

    /// Updates translation bounds and re-constrains current viewport.
    pub fn set_translate_extent(&mut self, extent: CoordinateExtent) {
        self.translate_extent = extent;
        self.viewport = self.constrain_viewport(self.viewport);
    }

    /// Clamps zoom and pan translation to `min_zoom..=max_zoom` and `translate_extent` (d3-zoom semantics).
    #[must_use]
    pub fn constrain_viewport(&self, vp: Viewport) -> Viewport {
        let zoom = clamp(vp.zoom, self.min_zoom, self.max_zoom);
        let te = self.translate_extent;
        let w = self.viewport_size.width;
        let h = self.viewport_size.height;

        let mut x = vp.x;
        let mut y = vp.y;

        if te[0][0].is_finite() && te[1][0].is_finite() {
            let max_x = -te[0][0] * zoom;
            let min_x = w - te[1][0] * zoom;
            if min_x <= max_x {
                x = clamp(x, min_x, max_x);
            } else {
                x = (min_x + max_x) / 2.0;
            }
        }
        if te[0][1].is_finite() && te[1][1].is_finite() {
            let max_y = -te[0][1] * zoom;
            let min_y = h - te[1][1] * zoom;
            if min_y <= max_y {
                y = clamp(y, min_y, max_y);
            } else {
                y = (min_y + max_y) / 2.0;
            }
        }

        Viewport { x, y, zoom }
    }

    /// Sets the viewport immediately (constrained and cancelling any running transition).
    pub fn set_viewport(&mut self, vp: Viewport) -> Viewport {
        self.transition = None;
        self.viewport = self.constrain_viewport(vp);
        self.viewport
    }

    /// Syncs the viewport silently from controlled props, cancelling any running transition.
    pub fn sync_viewport(&mut self, vp: Viewport) -> bool {
        self.transition = None;
        if self.viewport == vp {
            return false;
        }
        self.viewport = self.constrain_viewport(vp);
        true
    }

    /// Pans the viewport by screen-pixel delta `(dx, dy)`.
    pub fn pan_by(&mut self, dx: f64, dy: f64) -> (Viewport, bool) {
        self.transition = None;
        let prev = self.viewport;
        let next = self.constrain_viewport(Viewport {
            x: prev.x + dx,
            y: prev.y + dy,
            zoom: prev.zoom,
        });
        self.viewport = next;
        (next, next != prev)
    }

    /// Zooms to `target_zoom` keeping `focal_point` (pane-relative screen coordinates) anchored.
    pub fn zoom_at(&mut self, target_zoom: f64, focal_point: XYPosition) -> Viewport {
        self.transition = None;
        let prev = self.viewport;
        let next_zoom = clamp(target_zoom, self.min_zoom, self.max_zoom);
        let flow_x = (focal_point.x - prev.x) / prev.zoom;
        let flow_y = (focal_point.y - prev.y) / prev.zoom;
        let next = self.constrain_viewport(Viewport {
            x: focal_point.x - flow_x * next_zoom,
            y: focal_point.y - flow_y * next_zoom,
            zoom: next_zoom,
        });
        self.viewport = next;
        next
    }

    /// Applies a mouse wheel zoom matching upstream `wheelDelta`.
    pub fn zoom_by_wheel(
        &mut self,
        delta_y: f64,
        delta_mode: u32,
        ctrl_key: bool,
        is_mac: bool,
        focal_point: XYPosition,
    ) -> Viewport {
        let delta = wheel_delta(delta_y, delta_mode, ctrl_key, is_mac);
        let target_zoom = self.viewport.zoom * 2.0_f64.powf(delta);
        self.zoom_at(target_zoom, focal_point)
    }

    /// Applies wheel-based panning (`panOnScroll`), respecting axis mode and Shift horizontal scroll on non-Mac.
    #[allow(clippy::too_many_arguments)]
    pub fn pan_by_scroll(
        &mut self,
        delta_x: f64,
        delta_y: f64,
        delta_mode: u32,
        shift_key: bool,
        is_mac: bool,
        mode: PanOnScrollMode,
        speed: f64,
    ) -> Viewport {
        self.transition = None;
        let normalize = if delta_mode == 1 { 20.0 } else { 1.0 };
        let mut dx = if mode == PanOnScrollMode::Vertical {
            0.0
        } else {
            delta_x * normalize
        };
        let mut dy = if mode == PanOnScrollMode::Horizontal {
            0.0
        } else {
            delta_y * normalize
        };

        if !is_mac && shift_key && mode != PanOnScrollMode::Vertical {
            dx = delta_y * normalize;
            dy = 0.0;
        }

        let (vp, _) = self.pan_by(-dx * speed, -dy * speed);
        vp
    }

    /// Starts a pane pointer drag gesture.
    pub fn pointer_down(&mut self, screen_x: f64, screen_y: f64) {
        self.transition = None;
        self.pointer_drag = Some(PointerDragState {
            start_screen: XYPosition::new(screen_x, screen_y),
            start_viewport: self.viewport,
            threshold_crossed: false,
        });
    }

    /// Updates an active pane pointer drag gesture; returns `Some((viewport, just_started))` once threshold crossed.
    pub fn pointer_move(
        &mut self,
        screen_x: f64,
        screen_y: f64,
        drag_threshold: f64,
    ) -> Option<(Viewport, bool)> {
        let mut state = self.pointer_drag?;
        let dx = screen_x - state.start_screen.x;
        let dy = screen_y - state.start_screen.y;
        let mut just_started = false;

        if !state.threshold_crossed {
            if dx * dx + dy * dy <= drag_threshold * drag_threshold {
                return None;
            }
            state.threshold_crossed = true;
            just_started = true;
        }

        self.pointer_drag = Some(state);
        let next = self.constrain_viewport(Viewport {
            x: state.start_viewport.x + dx,
            y: state.start_viewport.y + dy,
            zoom: state.start_viewport.zoom,
        });
        self.viewport = next;
        Some((next, just_started))
    }

    /// Ends the active pane pointer drag gesture. Returns `true` if a drag had crossed threshold.
    pub fn pointer_up(&mut self) -> bool {
        self.pointer_drag
            .take()
            .is_some_and(|s| s.threshold_crossed)
    }

    /// Begins a two-touch pinch zoom gesture.
    pub fn pinch_start(&mut self, p1: XYPosition, p2: XYPosition) {
        self.transition = None;
        let dist = ((p2.x - p1.x).powi(2) + (p2.y - p1.y).powi(2))
            .sqrt()
            .max(1.0);
        let mid = XYPosition::new((p1.x + p2.x) / 2.0, (p1.y + p2.y) / 2.0);
        self.pinch = Some(PinchState {
            start_distance: dist,
            start_zoom: self.viewport.zoom,
            start_midpoint: mid,
            start_viewport: self.viewport,
        });
    }

    /// Updates an active pinch zoom gesture.
    pub fn pinch_move(&mut self, p1: XYPosition, p2: XYPosition) -> Option<Viewport> {
        let state = self.pinch?;
        let dist = ((p2.x - p1.x).powi(2) + (p2.y - p1.y).powi(2))
            .sqrt()
            .max(1.0);
        let mid = XYPosition::new((p1.x + p2.x) / 2.0, (p1.y + p2.y) / 2.0);
        let next_zoom = clamp(
            state.start_zoom * (dist / state.start_distance),
            self.min_zoom,
            self.max_zoom,
        );
        let flow_x = (state.start_midpoint.x - state.start_viewport.x) / state.start_viewport.zoom;
        let flow_y = (state.start_midpoint.y - state.start_viewport.y) / state.start_viewport.zoom;
        let next = self.constrain_viewport(Viewport {
            x: mid.x - flow_x * next_zoom,
            y: mid.y - flow_y * next_zoom,
            zoom: next_zoom,
        });
        self.viewport = next;
        Some(next)
    }

    /// Ends the active pinch gesture.
    pub fn pinch_end(&mut self) {
        self.pinch = None;
    }

    /// Starts an animated viewport transition. Returns the immediate viewport if `duration_ms <= 0`.
    pub fn start_transition(
        &mut self,
        target: Viewport,
        duration_ms: f64,
        interpolate: ViewportInterpolate,
        now_ms: f64,
    ) -> Option<Viewport> {
        let constrained = self.constrain_viewport(target);
        if duration_ms <= 0.0 || !duration_ms.is_finite() {
            self.transition = None;
            self.viewport = constrained;
            return Some(constrained);
        }
        self.transition = Some(ViewportTransition {
            start: self.viewport,
            target: constrained,
            start_time_ms: now_ms,
            duration_ms,
            interpolate,
            viewport_width: self.viewport_size.width.max(1.0),
            viewport_height: self.viewport_size.height.max(1.0),
        });
        None
    }

    /// Samples the active transition at an already-eased interpolation factor `t`,
    /// supporting both [`ViewportInterpolate::Linear`] and van Wijk/Nuij [`ViewportInterpolate::Smooth`] paths.
    pub fn sample_transition_at(&mut self, t: f64) -> Option<Viewport> {
        let tr = self.transition?;
        let next = match tr.interpolate {
            ViewportInterpolate::Linear => Viewport {
                x: tr.start.x + (tr.target.x - tr.start.x) * t,
                y: tr.start.y + (tr.target.y - tr.start.y) * t,
                zoom: tr.start.zoom + (tr.target.zoom - tr.start.zoom) * t,
            },
            ViewportInterpolate::Smooth => interpolate_zoom_view(
                tr.start,
                tr.target,
                tr.viewport_width,
                tr.viewport_height,
                t,
            ),
        };
        self.viewport = self.constrain_viewport(next);
        Some(self.viewport)
    }

    /// Snaps the active transition to its constrained target and clears transition state.
    pub fn finish_transition(&mut self) -> Option<Viewport> {
        let tr = self.transition.take()?;
        self.viewport = self.constrain_viewport(tr.target);
        Some(self.viewport)
    }

    /// Advances the active transition to `now_ms`.
    /// Returns `Some((viewport, done))` when a transition was active.
    pub fn tick_transition(&mut self, now_ms: f64) -> Option<(Viewport, bool)> {
        let tr = self.transition?;
        let raw_t = clamp((now_ms - tr.start_time_ms) / tr.duration_ms, 0.0, 1.0);
        if raw_t >= 1.0 {
            let final_vp = self.finish_transition()?;
            return Some((final_vp, true));
        }
        let eased = cubic_in_out(raw_t);
        let vp = self.sample_transition_at(eased)?;
        Some((vp, false))
    }

    /// Cancels any active viewport transition.
    pub fn cancel_transition(&mut self) {
        self.transition = None;
    }

    /// Returns whether an animated transition is currently running.
    #[must_use]
    pub const fn is_transitioning(&self) -> bool {
        self.transition.is_some()
    }
}

/// Computes wheel zoom delta matching upstream `xypanzoom/utils.ts`.
#[must_use]
pub fn wheel_delta(delta_y: f64, delta_mode: u32, ctrl_key: bool, is_mac: bool) -> f64 {
    let factor = if ctrl_key && is_mac { 10.0 } else { 1.0 };
    let scale = match delta_mode {
        1 => 0.05,
        0 => 0.002,
        _ => 1.0,
    };
    -delta_y * scale * factor
}

/// Cubic ease-in-out curve matching `d3-ease`'s `easeCubicInOut`.
#[must_use]
pub fn cubic_in_out(t: f64) -> f64 {
    let mut x = t * 2.0;
    if x <= 1.0 {
        (x * x * x) / 2.0
    } else {
        x -= 2.0;
        (x * x * x + 2.0) / 2.0
    }
}

/// van Wijk & Nuij smooth zoom-and-pan interpolation matching `d3-interpolate`'s `interpolateZoom`.
fn interpolate_zoom_view(
    start: Viewport,
    target: Viewport,
    width: f64,
    height: f64,
    t: f64,
) -> Viewport {
    let w0 = width / start.zoom;
    let w1 = width / target.zoom;
    let ux0 = (width / 2.0 - start.x) / start.zoom;
    let uy0 = (height / 2.0 - start.y) / start.zoom;
    let ux1 = (width / 2.0 - target.x) / target.zoom;
    let uy1 = (height / 2.0 - target.y) / target.zoom;

    let dx = ux1 - ux0;
    let dy = uy1 - uy0;
    let d2 = dx * dx + dy * dy;
    let rho = std::f64::consts::SQRT_2;
    let rho2 = 2.0;
    let rho4 = 4.0;

    if d2 < 1e-12 {
        let zoom = start.zoom * (target.zoom / start.zoom).powf(t);
        return Viewport {
            x: width / 2.0 - ux0 * zoom,
            y: height / 2.0 - uy0 * zoom,
            zoom,
        };
    }

    let d1 = d2.sqrt();
    let b0 = (w1 * w1 - w0 * w0 + rho4 * d2) / (2.0 * w0 * rho2 * d1);
    let b1 = (w1 * w1 - w0 * w0 - rho4 * d2) / (2.0 * w1 * rho2 * d1);
    let r0 = b0.hypot(1.0) - b0;
    let r1 = b1.hypot(1.0) - b1;
    let r0 = r0.max(1e-12).ln();
    let r1 = r1.max(1e-12).ln();
    let s = (r1 - r0) / rho;

    if !s.is_finite() || s.abs() < 1e-12 {
        return Viewport {
            x: start.x + (target.x - start.x) * t,
            y: start.y + (target.y - start.y) * t,
            zoom: start.zoom + (target.zoom - start.zoom) * t,
        };
    }

    let u_s = t * s;
    let cosh_r0 = r0.cosh();
    let u = (w0 / (rho2 * d1)) * (cosh_r0 * (rho * u_s + r0).tanh() - r0.sinh());
    let w = w0 * cosh_r0 / (rho * u_s + r0).cosh();
    let zoom = width / w;
    let cx = ux0 + u * dx;
    let cy = uy0 + u * dy;

    Viewport {
        x: width / 2.0 - cx * zoom,
        y: height / 2.0 - cy * zoom,
        zoom,
    }
}
