import type { Viewport } from '../types';
import { getHostForElement, isMacOs } from '../utils/dom';
import type { WasmFlowEngine } from '../wasm';

export type WasmMinimapOptions = {
  pannable: boolean;
  zoomable: boolean;
  inversePan: boolean;
  zoomStep: number;
  getViewScale: () => number;
  onViewportChange: (vp: Viewport) => void;
};

/**
 * Zero-D3 MiniMap pan/zoom interaction controller delegating math to Rust `MiniMapEngine`.
 */
export class WasmMinimap {
  private opts: WasmMinimapOptions = {
    pannable: false,
    zoomable: false,
    inversePan: false,
    zoomStep: 1,
    getViewScale: () => 1,
    onViewportChange: () => {},
  };
  private lastPoint: { x: number; y: number } | null = null;
  private activePointerId: number | null = null;

  constructor(
    private svgElement: SVGSVGElement,
    private engine: WasmFlowEngine,
  ) {
    svgElement.addEventListener('pointerdown', this.onPointerDown);
    svgElement.addEventListener('wheel', this.onWheel, { passive: false });
  }

  update(options: WasmMinimapOptions): void {
    this.opts = options;
  }

  private onPointerDown = (event: PointerEvent): void => {
    if (!this.opts.pannable || event.button !== 0) {
      return;
    }
    this.activePointerId = event.pointerId;
    this.lastPoint = { x: event.clientX, y: event.clientY };
    const doc = getHostForElement(this.svgElement);
    doc.addEventListener('pointermove', this.onPointerMove as EventListener);
    doc.addEventListener('pointerup', this.onPointerUp as EventListener);
    doc.addEventListener('pointercancel', this.onPointerUp as EventListener);
  };

  private onPointerMove = (event: PointerEvent): void => {
    if (!this.lastPoint || event.pointerId !== this.activePointerId) {
      return;
    }
    const dx = event.clientX - this.lastPoint.x;
    const dy = event.clientY - this.lastPoint.y;
    this.lastPoint = { x: event.clientX, y: event.clientY };

    const next = this.engine.computeMiniMapPan(
      dx,
      dy,
      this.opts.getViewScale(),
      this.opts.inversePan,
    ) as Viewport;
    this.opts.onViewportChange(next);
  };

  private onPointerUp = (event: PointerEvent): void => {
    if (event.pointerId !== this.activePointerId) {
      return;
    }
    const doc = getHostForElement(this.svgElement);
    doc.removeEventListener('pointermove', this.onPointerMove as EventListener);
    doc.removeEventListener('pointerup', this.onPointerUp as EventListener);
    doc.removeEventListener('pointercancel', this.onPointerUp as EventListener);
    this.activePointerId = null;
    this.lastPoint = null;
  };

  private onWheel = (event: WheelEvent): void => {
    if (!this.opts.zoomable) {
      return;
    }
    event.preventDefault();
    event.stopPropagation();
    const next = this.engine.computeMiniMapZoom(
      event.deltaY,
      event.deltaMode,
      event.ctrlKey,
      isMacOs(),
      this.opts.zoomStep,
    ) as Viewport;
    this.opts.onViewportChange(next);
  };

  destroy(): void {
    this.svgElement.removeEventListener('pointerdown', this.onPointerDown);
    this.svgElement.removeEventListener('wheel', this.onWheel);
  }
}
