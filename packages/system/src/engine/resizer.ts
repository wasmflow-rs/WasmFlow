import type {
  ControlPosition,
  NodeChange,
  OnResize,
  OnResizeEnd,
  OnResizeStart,
  ResizeControlDirection,
  ResizeParams,
  ResizeParamsWithDirection,
  ShouldResize,
  XYPosition,
} from '../types';
import { getHostForElement } from '../utils/dom';
import type { WasmFlowEngine } from '../wasm';

export type WasmResizerOptions = {
  nodeId: string;
  controlPosition: ControlPosition;
  minWidth: number;
  maxWidth: number;
  minHeight: number;
  maxHeight: number;
  keepAspectRatio: boolean;
  resizeDirection?: ResizeControlDirection;
  getPaneElement: () => HTMLElement | null;
  onChanges: (changes: NodeChange[]) => void;
  shouldResize?: ShouldResize;
  onResizeStart?: OnResizeStart;
  onResize?: OnResize;
  onResizeEnd?: OnResizeEnd;
};

/**
 * Zero-D3 native PointerEvent resize adapter delegating constraint math to Rust `ResizeEngine`.
 */
export class WasmResizer {
  private opts: WasmResizerOptions | null = null;
  private activePointerId: number | null = null;
  private paneBounds: DOMRect | null = null;
  private boundDoc: Document | ShadowRoot | null = null;

  constructor(
    private domNode: HTMLElement,
    private engine: WasmFlowEngine,
  ) {
    domNode.addEventListener('pointerdown', this.onPointerDown);
  }

  update(options: WasmResizerOptions): void {
    this.opts = options;
  }

  private detachDocListeners(): void {
    if (!this.boundDoc) {
      return;
    }
    this.boundDoc.removeEventListener('pointermove', this.onPointerMove as EventListener);
    this.boundDoc.removeEventListener('pointerup', this.onPointerUp as EventListener);
    this.boundDoc.removeEventListener('pointercancel', this.onPointerUp as EventListener);
    this.boundDoc = null;
  }

  private onPointerDown = (event: PointerEvent): void => {
    const opts = this.opts;
    if (!opts || event.button !== 0) {
      return;
    }
    event.stopPropagation();
    const pane = opts.getPaneElement();
    this.paneBounds = pane?.getBoundingClientRect() ?? null;
    const screenX = event.clientX - (this.paneBounds?.left ?? 0);
    const screenY = event.clientY - (this.paneBounds?.top ?? 0);
    const flow = this.engine.screenToFlowPosition(screenX, screenY, false) as XYPosition;

    const startParams = this.engine.startResize(
      opts.nodeId,
      opts.controlPosition,
      flow.x,
      flow.y,
      {
        minWidth: opts.minWidth,
        maxWidth: opts.maxWidth,
        minHeight: opts.minHeight,
        maxHeight: opts.maxHeight,
      },
      opts.keepAspectRatio,
      opts.resizeDirection,
    ) as ResizeParams | undefined;

    if (!startParams) {
      return;
    }

    this.activePointerId = event.pointerId;
    opts.onResizeStart?.(event, startParams);

    const doc = getHostForElement(event.composedPath?.()?.[0] ?? this.domNode);
    this.boundDoc = doc;
    doc.addEventListener('pointermove', this.onPointerMove as EventListener);
    doc.addEventListener('pointerup', this.onPointerUp as EventListener);
    doc.addEventListener('pointercancel', this.onPointerUp as EventListener);
  };

  private onPointerMove = (event: PointerEvent): void => {
    const opts = this.opts;
    if (!opts || event.pointerId !== this.activePointerId) {
      return;
    }
    const screenX = event.clientX - (this.paneBounds?.left ?? 0);
    const screenY = event.clientY - (this.paneBounds?.top ?? 0);
    const flow = this.engine.screenToFlowPosition(screenX, screenY, false) as XYPosition;

    const res = this.engine.updateResize(flow.x, flow.y) as {
      changed: boolean;
      params: ResizeParamsWithDirection;
      changes: NodeChange[];
    };
    if (!res.changed) {
      return;
    }
    if (opts.shouldResize && opts.shouldResize(event, res.params) === false) {
      return;
    }
    opts.onResize?.(event, res.params);
    opts.onChanges(res.changes);
  };

  private onPointerUp = (event: PointerEvent): void => {
    const opts = this.opts;
    if (event.pointerId !== this.activePointerId) {
      return;
    }
    this.detachDocListeners();
    this.activePointerId = null;

    const res = this.engine.endResize() as { params: ResizeParams; change: NodeChange } | undefined;
    if (res && opts) {
      opts.onResizeEnd?.(event, res.params);
      opts.onChanges([res.change]);
    }
  };

  destroy(): void {
    this.detachDocListeners();
    this.domNode.removeEventListener('pointerdown', this.onPointerDown);
  }
}
