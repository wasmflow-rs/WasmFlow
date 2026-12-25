import type { NodeChange, NodeDragItem, Viewport, XYPosition } from '../types';
import { getHostForElement } from '../utils/dom';
import { eventHasSelector } from '../utils/events';
import { calcAutoPan } from '../utils/general';
import type { WasmFlowEngine } from '../wasm';

export type WasmDragOptions = {
  nodeId?: string;
  noDragClassName?: string;
  handleSelector?: string;
  isSelectable?: boolean;
  getPaneElement: () => HTMLElement | null;
  getMultiSelectionActive: () => boolean;
  getAutoPanOnNodeDrag: () => boolean;
  getAutoPanSpeed: () => number;
  panBy: (delta: XYPosition) => boolean;
  onNodeMouseDown?: (nodeId: string) => void;
  onChanges: (changes: NodeChange[], dragItems: NodeDragItem[], phase: 'start' | 'drag' | 'stop', event: PointerEvent) => void;
  onError?: (id: string, message: string) => void;
};

type DragResult = {
  justStarted: boolean;
  dragging: boolean;
  changed: boolean;
  changes: NodeChange[];
  dragItems: NodeDragItem[];
  diagnostics: { id: string; message: string }[];
};

/**
 * Zero-D3 native PointerEvent drag adapter delegating drag math & snapping to Rust `DragEngine`.
 */
export class WasmDrag {
  private opts: WasmDragOptions | null = null;
  private activePointerId: number | null = null;
  private autoPanRaf: number | null = null;
  private lastScreen: XYPosition = { x: 0, y: 0 };
  private lastEvent: PointerEvent | null = null;
  private paneBounds: DOMRect | null = null;
  private started = false;
  private moved = false;
  private aborted = false;
  private activeTouchPointers = new Set<number>();
  private boundDoc: Document | ShadowRoot | null = null;
  private cleanupSuppressClick: (() => void) | null = null;

  constructor(
    private domNode: HTMLElement,
    private engine: WasmFlowEngine,
  ) {
    domNode.addEventListener('pointerdown', this.onPointerDown);
    domNode.addEventListener('touchstart', this.onTouchStart, { passive: true });
  }

  update(options: WasmDragOptions): void {
    this.opts = options;
  }

  private onTouchStart = (event: TouchEvent): void => {
    if (event.touches.length > 1) {
      this.abortActiveDrag();
    }
  };

  private onTouchMove = (event: TouchEvent): void => {
    if (event.touches.length > 1) {
      this.abortActiveDrag();
    }
  };

  private abortActiveDrag(): void {
    if (this.activePointerId === null) {
      return;
    }
    this.aborted = true;
    this.stopAutoPan();
  }

  private detachDocListeners(): void {
    if (!this.boundDoc) {
      return;
    }
    this.boundDoc.removeEventListener('pointermove', this.onPointerMove as EventListener);
    this.boundDoc.removeEventListener('pointerup', this.onPointerUp as EventListener);
    this.boundDoc.removeEventListener('pointercancel', this.onPointerUp as EventListener);
    this.boundDoc.removeEventListener('touchmove', this.onTouchMove as EventListener);
    this.boundDoc = null;
  }

  private onPointerDown = (event: PointerEvent): void => {
    const opts = this.opts;
    if (!opts || event.button !== 0) {
      return;
    }
    if (event.pointerType === 'touch') {
      this.activeTouchPointers.add(event.pointerId);
      if (this.activeTouchPointers.size > 1) {
        this.abortActiveDrag();
        return;
      }
    }
    if (opts.noDragClassName && eventHasSelector(event, `.${opts.noDragClassName}`, this.domNode)) {
      return;
    }
    if (opts.handleSelector && !eventHasSelector(event, opts.handleSelector, this.domNode)) {
      return;
    }

    const pane = opts.getPaneElement();
    this.paneBounds = pane?.getBoundingClientRect() ?? null;
    const screenX = event.clientX - (this.paneBounds?.left ?? 0);
    const screenY = event.clientY - (this.paneBounds?.top ?? 0);
    const flow = this.engine.screenToFlowPosition(screenX, screenY, false) as XYPosition;

    this.activePointerId = event.pointerId;
    this.lastScreen = { x: screenX, y: screenY };
    this.lastEvent = event;
    this.started = false;
    this.moved = false;
    this.aborted = false;

    if (opts.isSelectable && opts.nodeId) {
      opts.onNodeMouseDown?.(opts.nodeId);
    }

    const res = this.engine.startDrag(
      screenX,
      screenY,
      flow.x,
      flow.y,
      opts.nodeId,
      opts.getMultiSelectionActive(),
    ) as DragResult;

    if (res.justStarted) {
      this.started = true;
      opts.onChanges(res.changes, res.dragItems, 'start', event);
    }

    const doc = getHostForElement(event.composedPath?.()?.[0] ?? this.domNode);
    this.boundDoc = doc;
    doc.addEventListener('pointermove', this.onPointerMove as EventListener);
    doc.addEventListener('pointerup', this.onPointerUp as EventListener);
    doc.addEventListener('pointercancel', this.onPointerUp as EventListener);
    doc.addEventListener('touchmove', this.onTouchMove as EventListener, { passive: true });
  };

  private onPointerMove = (event: PointerEvent): void => {
    const opts = this.opts;
    if (!opts || event.pointerId !== this.activePointerId || this.aborted) {
      return;
    }
    this.lastEvent = event;
    const screenX = event.clientX - (this.paneBounds?.left ?? 0);
    const screenY = event.clientY - (this.paneBounds?.top ?? 0);
    this.lastScreen = { x: screenX, y: screenY };
    const flow = this.engine.screenToFlowPosition(screenX, screenY, false) as XYPosition;

    const res = this.engine.updateDrag(
      screenX,
      screenY,
      flow.x,
      flow.y,
      opts.getMultiSelectionActive(),
    ) as DragResult;

    for (const d of res.diagnostics) {
      opts.onError?.(d.id, d.message);
    }

    if (res.justStarted) {
      this.started = true;
      opts.onChanges(res.changes, res.dragItems, 'start', event);
      if (opts.getAutoPanOnNodeDrag() && this.autoPanRaf === null) {
        this.startAutoPan();
      }
    }

    if (res.changed) {
      this.moved = true;
      opts.onChanges(res.changes, res.dragItems, 'drag', event);
    }
  };

  private startAutoPan(): void {
    const tick = () => {
      const opts = this.opts;
      if (!opts || !this.started || !this.paneBounds || !opts.getAutoPanOnNodeDrag()) {
        this.autoPanRaf = null;
        return;
      }
      const raw = calcAutoPan(
        this.lastScreen,
        { width: this.paneBounds.width, height: this.paneBounds.height },
        opts.getAutoPanSpeed(),
        40,
      );
      const [dx, dy] = this.engine.constrainAutoPan(raw[0], raw[1]) as [number, number];
      if ((dx !== 0 || dy !== 0) && opts.panBy({ x: dx, y: dy }) && this.lastEvent) {
        const vp = this.engine.getViewport() as Viewport;
        const flow = {
          x: (this.lastScreen.x - vp.x) / vp.zoom,
          y: (this.lastScreen.y - vp.y) / vp.zoom,
        };
        const res = this.engine.updateDrag(
          this.lastScreen.x,
          this.lastScreen.y,
          flow.x,
          flow.y,
          opts.getMultiSelectionActive(),
        ) as DragResult;
        if (res.changed) {
          this.moved = true;
          opts.onChanges(res.changes, res.dragItems, 'drag', this.lastEvent);
        }
      }
      this.autoPanRaf = requestAnimationFrame(tick);
    };
    this.autoPanRaf = requestAnimationFrame(tick);
  }

  private stopAutoPan(): void {
    if (this.autoPanRaf !== null) {
      cancelAnimationFrame(this.autoPanRaf);
      this.autoPanRaf = null;
    }
  }

  private suppressNextClick(sourceEvent: PointerEvent): void {
    this.cleanupSuppressClick?.();
    const view = sourceEvent.view ?? window;
    const handler = (clickEvent: MouseEvent) => {
      const target = clickEvent.target as globalThis.Node | null;
      const path = clickEvent.composedPath?.() ?? [];
      const hitNode = path.length > 0 ? path.includes(this.domNode) : this.domNode.contains(target);
      if (!hitNode) {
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

  private onPointerUp = (event: PointerEvent): void => {
    this.activeTouchPointers.delete(event.pointerId);
    const opts = this.opts;
    if (event.pointerId !== this.activePointerId) {
      return;
    }
    this.stopAutoPan();
    this.detachDocListeners();

    const endRes = this.engine.endDrag() as {
      changed: boolean;
      changes: NodeChange[];
      dragItems: NodeDragItem[];
    };

    const target = event.target as globalThis.Node | null;
    const path = event.composedPath?.() ?? [];
    const releasedOutside =
      path.length > 0 ? !path.includes(this.domNode) : !this.domNode.contains(target);

    if (releasedOutside || this.moved) {
      this.suppressNextClick(event);
    }

    if (this.started && opts) {
      opts.onChanges(endRes.changes, endRes.dragItems, 'stop', event);
    }

    this.activePointerId = null;
    this.started = false;
    this.moved = false;
    this.aborted = false;
    this.lastEvent = null;
  };

  destroy(): void {
    this.stopAutoPan();
    this.detachDocListeners();
    this.cleanupSuppressClick?.();
    this.domNode.removeEventListener('pointerdown', this.onPointerDown);
    this.domNode.removeEventListener('touchstart', this.onTouchStart);
  }
}
