import { PanOnScrollMode, type OnMove, type Viewport, type ViewportHelperFunctionOptions } from '../types';
import { getHostForElement, isMacOs } from '../utils/dom';
import { eventHasSelector } from '../utils/events';
import { clamp } from '../utils/general';
import type { WasmFlowEngine } from '../wasm';

export const isLeftClickPan = (panOnDrag: boolean | number[]): boolean =>
  panOnDrag === true || (Array.isArray(panOnDrag) && panOnDrag.includes(0));

export type WasmPanZoomUpdateOptions = {
  noWheelClassName: string;
  noPanClassName: string;
  userSelectionActive: boolean;
  panOnScroll: boolean;
  panOnDrag: boolean | number[];
  panOnScrollMode: PanOnScrollMode;
  panOnScrollSpeed: number;
  preventScrolling: boolean;
  zoomOnPinch: boolean;
  zoomOnScroll: boolean;
  zoomOnDoubleClick: boolean;
  panActivationKeyPressed?: boolean;
  zoomActivationKeyPressed: boolean;
  selectionActive?: boolean;
  connectionInProgress: boolean;
  paneDragThreshold: number;
  lib: string;
  onViewportChange: (vp: Viewport) => void;
  onDraggingChange: (dragging: boolean) => void;
  onPanZoomStart?: OnMove;
  onPanZoom?: OnMove;
  onPanZoomEnd?: OnMove;
  onPaneContextMenu?: (event: MouseEvent) => void;
};

/**
 * Zero-D3 native DOM pan/zoom/pinch/transition controller delegating all math to Rust `PanZoomEngine`.
 */
export class WasmPanZoom {
  private opts: WasmPanZoomUpdateOptions | null = null;
  private rafId: number | null = null;
  private scrollEndTimer: ReturnType<typeof setTimeout> | null = null;
  private isPanScrolling = false;
  private activePointerId: number | null = null;
  private activeButton = 0;
  private activeTouches = new Map<number, { x: number; y: number }>();
  private isPinching = false;
  private wheelBound = false;
  private wheelPassive = true;
  private cleanupSuppressClick: (() => void) | null = null;
  private resizeObserver: ResizeObserver | null = null;
  private transitionResolve: ((done: boolean) => void) | null = null;
  private bounds: DOMRect;

  constructor(
    private domNode: HTMLElement,
    private engine: WasmFlowEngine,
  ) {
    this.bounds = domNode.getBoundingClientRect();
    engine.setViewportSize(this.bounds.width, this.bounds.height);

    if (typeof ResizeObserver !== 'undefined') {
      this.resizeObserver = new ResizeObserver((entries) => {
        const entry = entries[0];
        if (entry?.contentRect) {
          this.bounds = domNode.getBoundingClientRect();
          engine.setViewportSize(entry.contentRect.width, entry.contentRect.height);
        }
      });
      this.resizeObserver.observe(domNode);
    }

    domNode.addEventListener('pointerdown', this.onPointerDown);
    domNode.addEventListener('dblclick', this.onDoubleClick);
    domNode.addEventListener('touchstart', this.onTouchStart, { passive: false });
    domNode.addEventListener('touchmove', this.onTouchMove, { passive: false });
    domNode.addEventListener('touchend', this.onTouchEnd);
    domNode.addEventListener('touchcancel', this.onTouchEnd);
  }

  update(options: WasmPanZoomUpdateOptions): void {
    this.opts = options;
    const nextPassive =
      !options.preventScrolling &&
      !options.zoomOnScroll &&
      !options.panOnScroll &&
      !options.zoomOnPinch;
    if (!this.wheelBound || nextPassive !== this.wheelPassive) {
      if (this.wheelBound) {
        this.domNode.removeEventListener('wheel', this.onWheel);
      }
      this.wheelBound = true;
      this.wheelPassive = nextPassive;
      this.domNode.addEventListener('wheel', this.onWheel, { passive: nextPassive });
    }
  }

  getViewport(): Viewport {
    return this.engine.getViewport() as Viewport;
  }

  setViewport(vp: Viewport, options?: ViewportHelperFunctionOptions): Promise<boolean> {
    this.cancelTransition();
    const duration = options?.duration ?? 0;
    const ease = options?.ease;
    const immediate = this.engine.startViewportTransition(
      vp,
      duration,
      options?.interpolate ?? 'smooth',
      0,
    ) as { viewport: Viewport; done: boolean } | undefined;

    if (immediate) {
      this.opts?.onViewportChange(immediate.viewport);
      return Promise.resolve(true);
    }

    return new Promise<boolean>((resolve) => {
      this.transitionResolve = resolve;
      let rafStart: number | null = null;
      const tick = (now: number) => {
        if (rafStart === null) {
          rafStart = now;
        }
        const elapsed = Math.max(0, now - rafStart);
        if (ease) {
          const rawT = clamp(elapsed / duration, 0, 1);
          if (rawT >= 1) {
            const finalVp = this.engine.finishViewportTransition() as Viewport | undefined;
            this.rafId = null;
            this.transitionResolve = null;
            if (finalVp) {
              this.opts?.onViewportChange(finalVp);
              resolve(true);
            } else {
              resolve(false);
            }
            return;
          }
          const sampled = this.engine.sampleTransitionAt(ease(rawT)) as Viewport | undefined;
          if (!sampled) {
            this.rafId = null;
            this.transitionResolve = null;
            resolve(false);
            return;
          }
          this.opts?.onViewportChange(sampled);
          this.rafId = requestAnimationFrame(tick);
          return;
        }

        const res = this.engine.tickViewportTransition(elapsed) as
          | { viewport: Viewport; done: boolean }
          | undefined;
        if (!res) {
          this.rafId = null;
          this.transitionResolve = null;
          resolve(false);
          return;
        }
        this.opts?.onViewportChange(res.viewport);
        if (res.done) {
          this.rafId = null;
          this.transitionResolve = null;
          resolve(true);
        } else {
          this.rafId = requestAnimationFrame(tick);
        }
      };
      this.rafId = requestAnimationFrame(tick);
    });
  }

  /** Silently syncs controlled viewport props without firing `onMoveStart`, `onMove`, or `onMoveEnd`. */
  syncViewport(vp: Viewport): void {
    this.cancelTransition();
    this.engine.syncViewport(vp);
  }

  panBy(dx: number, dy: number): boolean {
    this.cancelTransition();
    const res = this.engine.panBy(dx, dy) as { viewport: Viewport; changed: boolean };
    if (res.changed) {
      this.opts?.onViewportChange(res.viewport);
    }
    return res.changed;
  }

  zoomTo(zoom: number, options?: ViewportHelperFunctionOptions): Promise<boolean> {
    const vp = this.getViewport();
    const rect = this.domNode.getBoundingClientRect();
    const prev = this.engine.getViewport() as Viewport;
    const next = this.engine.zoomAt(zoom, rect.width / 2, rect.height / 2) as Viewport;
    if ((options?.duration ?? 0) > 0) {
      this.engine.setViewport(prev);
      return this.setViewport(next, options);
    }
    this.opts?.onViewportChange(next);
    return Promise.resolve(next.zoom !== vp.zoom || next.x !== vp.x || next.y !== vp.y);
  }

  zoomBy(factor: number, options?: ViewportHelperFunctionOptions): Promise<boolean> {
    return this.zoomTo(this.getViewport().zoom * factor, options);
  }

  private suppressNextClick(sourceEvent: PointerEvent | MouseEvent): void {
    this.cleanupSuppressClick?.();
    const view = sourceEvent.view ?? (typeof window !== 'undefined' ? window : null);
    if (!view) {
      return;
    }
    const handler = (clickEvent: MouseEvent) => {
      const target = clickEvent.target as Node | null;
      if (target && target !== this.domNode && !target.contains(this.domNode)) {
        return;
      }
      clickEvent.preventDefault();
      clickEvent.stopImmediatePropagation();
      this.cleanupSuppressClick?.();
    };
    view.addEventListener('click', handler, { capture: true });
    const timer = setTimeout(() => this.cleanupSuppressClick?.(), 0);
    this.cleanupSuppressClick = () => {
      clearTimeout(timer);
      view.removeEventListener('click', handler, { capture: true });
      this.cleanupSuppressClick = null;
    };
  }

  private cancelTransition(): void {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    this.engine.cancelViewportTransition();
    if (this.transitionResolve) {
      const resolve = this.transitionResolve;
      this.transitionResolve = null;
      resolve(false);
    }
  }

  private isButtonAllowed(button: number, opts: WasmPanZoomUpdateOptions): boolean {
    if (opts.panOnDrag === true) {
      return button === 0 || button === 1;
    }
    if (Array.isArray(opts.panOnDrag)) {
      return opts.panOnDrag.includes(button);
    }
    return false;
  }

  private onPointerDown = (event: PointerEvent): void => {
    const opts = this.opts;
    if (!opts || event.pointerType === 'touch') {
      return;
    }
    if (opts.userSelectionActive || opts.connectionInProgress) {
      return;
    }

    const middleOnElement =
      event.button === 1 &&
      this.isButtonAllowed(1, opts) &&
      (eventHasSelector(event, `.${opts.lib}-flow__node`, this.domNode) ||
        eventHasSelector(event, `.${opts.lib}-flow__edge`, this.domNode) ||
        eventHasSelector(event, `.${opts.lib}-flow__selection`, this.domNode) ||
        eventHasSelector(event, `.${opts.lib}-flow__nodesselection`, this.domNode));

    if (!middleOnElement && eventHasSelector(event, `.${opts.noPanClassName}`, this.domNode)) {
      return;
    }
    if (!this.isButtonAllowed(event.button, opts)) {
      return;
    }
    if (event.button === 0 && opts.selectionActive && !opts.panActivationKeyPressed) {
      return;
    }
    if (event.ctrlKey && !opts.panActivationKeyPressed) {
      return;
    }

    this.cancelTransition();
    this.activePointerId = event.pointerId;
    this.activeButton = event.button;
    this.bounds = this.domNode.getBoundingClientRect();
    this.engine.panPointerDown(event.clientX, event.clientY);

    const doc = getHostForElement(this.domNode);
    doc.addEventListener('pointermove', this.onPointerMove as EventListener);
    doc.addEventListener('pointerup', this.onPointerUp as EventListener);
    doc.addEventListener('pointercancel', this.onPointerUp as EventListener);
  };

  private onPointerMove = (event: PointerEvent): void => {
    const opts = this.opts;
    if (!opts || event.pointerId !== this.activePointerId) {
      return;
    }
    const prevViewport = this.getViewport();
    const res = this.engine.panPointerMove(event.clientX, event.clientY, opts.paneDragThreshold) as
      | { viewport: Viewport; justStarted: boolean }
      | undefined;
    if (!res) {
      return;
    }
    if (res.justStarted) {
      opts.onDraggingChange(true);
      opts.onPanZoomStart?.(event, prevViewport);
    }
    opts.onViewportChange(res.viewport);
    opts.onPanZoom?.(event, res.viewport);
  };

  private onPointerUp = (event: PointerEvent): void => {
    const opts = this.opts;
    if (event.pointerId !== this.activePointerId) {
      return;
    }
    const doc = getHostForElement(this.domNode);
    doc.removeEventListener('pointermove', this.onPointerMove as EventListener);
    doc.removeEventListener('pointerup', this.onPointerUp as EventListener);
    doc.removeEventListener('pointercancel', this.onPointerUp as EventListener);

    const dragged = this.engine.panPointerUp();
    this.activePointerId = null;

    if (dragged) {
      this.suppressNextClick(event);
    }

    if (
      !dragged &&
      this.activeButton === 2 &&
      Array.isArray(opts?.panOnDrag) &&
      opts.panOnDrag.includes(2)
    ) {
      opts.onPaneContextMenu?.(event);
    }

    if (dragged && opts) {
      opts.onDraggingChange(false);
      opts.onPanZoomEnd?.(event, this.getViewport());
    }
  };

  private onWheel = (event: WheelEvent): void => {
    const opts = this.opts;
    if (!opts || opts.userSelectionActive) {
      return;
    }
    const inNoWheel = eventHasSelector(event, `.${opts.noWheelClassName}`, this.domNode);
    if (inNoWheel) {
      if (event.ctrlKey) {
        event.preventDefault();
      }
      return;
    }

    if (!opts.zoomOnPinch && event.ctrlKey) {
      return;
    }

    const isPinch = event.ctrlKey && opts.zoomOnPinch;
    const isPanOnScroll = opts.panOnScroll && !opts.zoomActivationKeyPressed && !isPinch;
    const isZoomOnScroll = opts.zoomOnScroll || opts.zoomActivationKeyPressed || isPinch;

    if (!isPanOnScroll && !isZoomOnScroll) {
      if (opts.preventScrolling) {
        event.preventDefault();
      }
      return;
    }

    if (!isPanOnScroll && !opts.preventScrolling && !event.ctrlKey) {
      return;
    }

    if (isPanOnScroll && eventHasSelector(event, `.${opts.noPanClassName}`, this.domNode)) {
      return;
    }

    event.preventDefault();
    event.stopImmediatePropagation();
    this.cancelTransition();

    const mac = isMacOs();
    if (isPanOnScroll) {
      const next = this.engine.wheelPan(
        event.deltaX,
        event.deltaY,
        event.deltaMode,
        event.shiftKey,
        mac,
        opts.panOnScrollMode,
        opts.panOnScrollSpeed,
      ) as Viewport;

      this.opts?.onViewportChange(next);
      if (!this.isPanScrolling) {
        this.isPanScrolling = true;
        opts.onPanZoomStart?.(event, next);
      } else {
        opts.onPanZoom?.(event, next);
      }
      if (this.scrollEndTimer) {
        clearTimeout(this.scrollEndTimer);
      }
      this.scrollEndTimer = setTimeout(() => {
        this.isPanScrolling = false;
        this.opts?.onPanZoomEnd?.(event, next);
      }, 150);
      return;
    }

    const prev = this.getViewport();
    const rect = this.domNode.getBoundingClientRect();
    const focalX = event.clientX - rect.left;
    const focalY = event.clientY - rect.top;
    const next = this.engine.wheelZoom(
      event.deltaY,
      event.deltaMode,
      event.ctrlKey,
      mac,
      focalX,
      focalY,
    ) as Viewport;
    opts.onPanZoomStart?.(event, prev);
    opts.onViewportChange(next);
    opts.onPanZoom?.(event, next);
    opts.onPanZoomEnd?.(event, next);
  };

  private onDoubleClick = (event: MouseEvent): void => {
    const opts = this.opts;
    if (!opts || !opts.zoomOnDoubleClick || opts.userSelectionActive) {
      return;
    }
    if (eventHasSelector(event, `.${opts.noPanClassName}`, this.domNode)) {
      return;
    }
    const rect = this.domNode.getBoundingClientRect();
    const vp = this.getViewport();
    const factor = event.shiftKey ? 0.5 : 1.5;
    const target = this.engine.zoomAt(
      vp.zoom * factor,
      event.clientX - rect.left,
      event.clientY - rect.top,
    ) as Viewport;
    this.engine.setViewport(vp);
    void this.setViewport(target, { duration: 200 });
  };

  private isPanEnabled(opts: WasmPanZoomUpdateOptions): boolean {
    return opts.panOnDrag === true || (Array.isArray(opts.panOnDrag) && opts.panOnDrag.length > 0);
  }

  private onTouchStart = (event: TouchEvent): void => {
    const opts = this.opts;
    if (!opts || opts.userSelectionActive || opts.connectionInProgress) {
      return;
    }
    for (const touch of Array.from(event.changedTouches)) {
      this.activeTouches.set(touch.identifier, { x: touch.clientX, y: touch.clientY });
    }
    if (this.activeTouches.size >= 2) {
      if (!opts.zoomOnPinch) {
        event.preventDefault();
        return;
      }
      this.engine.panPointerUp();
      event.preventDefault();
      this.isPinching = true;
      const [p1, p2] = Array.from(this.activeTouches.values());
      const rect = this.domNode.getBoundingClientRect();
      this.engine.pinchStart(p1.x - rect.left, p1.y - rect.top, p2.x - rect.left, p2.y - rect.top);
    } else if (this.activeTouches.size === 1 && this.isPanEnabled(opts)) {
      if (eventHasSelector(event, `.${opts.noPanClassName}`, this.domNode)) {
        return;
      }
      const [p1] = Array.from(this.activeTouches.values());
      this.engine.panPointerDown(p1.x, p1.y);
    }
  };

  private onTouchMove = (event: TouchEvent): void => {
    const opts = this.opts;
    if (!opts) {
      return;
    }
    for (const touch of Array.from(event.changedTouches)) {
      this.activeTouches.set(touch.identifier, { x: touch.clientX, y: touch.clientY });
    }
    if (this.isPinching && this.activeTouches.size >= 2) {
      event.preventDefault();
      const [p1, p2] = Array.from(this.activeTouches.values());
      const rect = this.domNode.getBoundingClientRect();
      const vp = this.engine.pinchMove(
        p1.x - rect.left,
        p1.y - rect.top,
        p2.x - rect.left,
        p2.y - rect.top,
      ) as Viewport | undefined;
      if (vp) {
        opts.onViewportChange(vp);
        opts.onPanZoom?.(event, vp);
      }
    } else if (this.activeTouches.size === 1 && this.isPanEnabled(opts)) {
      const [p1] = Array.from(this.activeTouches.values());
      const res = this.engine.panPointerMove(p1.x, p1.y, opts.paneDragThreshold) as
        | { viewport: Viewport; justStarted: boolean }
        | undefined;
      if (res) {
        event.preventDefault();
        if (res.justStarted) {
          opts.onPanZoomStart?.(event, res.viewport);
        }
        opts.onViewportChange(res.viewport);
        opts.onPanZoom?.(event, res.viewport);
      }
    }
  };

  private onTouchEnd = (event: TouchEvent): void => {
    for (const touch of Array.from(event.changedTouches)) {
      this.activeTouches.delete(touch.identifier);
    }
    if (this.isPinching && this.activeTouches.size < 2) {
      this.isPinching = false;
      this.engine.pinchEnd();
      this.opts?.onPanZoomEnd?.(event, this.getViewport());
    }
    if (this.activeTouches.size === 0) {
      const dragged = this.engine.panPointerUp();
      if (dragged) {
        this.opts?.onPanZoomEnd?.(event, this.getViewport());
      }
    }
  };

  destroy(): void {
    this.cancelTransition();
    this.cleanupSuppressClick?.();
    if (this.scrollEndTimer) {
      clearTimeout(this.scrollEndTimer);
    }
    this.resizeObserver?.disconnect();
    const doc = getHostForElement(this.domNode);
    doc.removeEventListener('pointermove', this.onPointerMove as EventListener);
    doc.removeEventListener('pointerup', this.onPointerUp as EventListener);
    doc.removeEventListener('pointercancel', this.onPointerUp as EventListener);
    this.domNode.removeEventListener('pointerdown', this.onPointerDown);
    this.domNode.removeEventListener('wheel', this.onWheel);
    this.domNode.removeEventListener('dblclick', this.onDoubleClick);
    this.domNode.removeEventListener('touchstart', this.onTouchStart);
    this.domNode.removeEventListener('touchmove', this.onTouchMove);
    this.domNode.removeEventListener('touchend', this.onTouchEnd);
    this.domNode.removeEventListener('touchcancel', this.onTouchEnd);
  }
}
