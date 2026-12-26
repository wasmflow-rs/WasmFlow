import type { HTMLAttributes, ReactNode } from 'react';
import { createPortal } from 'react-dom';
import type { PanelPosition } from '@wasmflow-rs/system';
import { useOptionsStore } from '../hooks/storeHooks';
import type { ProOptions } from '../types';

export type PanelProps = HTMLAttributes<HTMLDivElement> & {
  position?: PanelPosition;
  children?: ReactNode;
};

export function Panel({
  position = 'top-left',
  className,
  style,
  children,
  ...rest
}: PanelProps) {
  const positionClasses = position.split('-').join(' ');
  return (
    <div
      {...rest}
      className={['wasm-flow__panel', positionClasses, className].filter(Boolean).join(' ')}
      style={style}
    >
      {children}
    </div>
  );
}

export type EdgeLabelRendererProps = {
  children: ReactNode;
};

export function EdgeLabelRenderer({ children }: EdgeLabelRendererProps) {
  const domNode = useOptionsStore((s) => s.domNode);
  const el = domNode?.querySelector('.wasm-flow__edgelabel-renderer') ?? null;
  if (!el) {
    return null;
  }
  return createPortal(children, el);
}

export function ViewportPortal({ children }: { children: ReactNode }) {
  const domNode = useOptionsStore((s) => s.domNode);
  const el = domNode?.querySelector('.wasm-flow__viewport-portal') ?? null;
  if (!el) {
    return null;
  }
  return createPortal(children, el);
}

export function A11yDescriptions() {
  const rfId = useOptionsStore((s) => s.rfId);
  const config = useOptionsStore((s) => s.ariaLabelConfig);
  const disableKeyboardA11y = useOptionsStore((s) => s.disableKeyboardA11y);
  const liveMessage = useOptionsStore((s) => s.ariaLiveMessage);

  return (
    <>
      <div id={`wasm-flow__node-desc-${rfId}`} style={{ display: 'none' }}>
        {disableKeyboardA11y
          ? config['node.a11yDescription.keyboardDisabled']
          : config['node.a11yDescription.default']}
      </div>
      <div id={`wasm-flow__edge-desc-${rfId}`} style={{ display: 'none' }}>
        {config['edge.a11yDescription.default']}
      </div>
      <div
        id={`wasm-flow__aria-live-${rfId}`}
        aria-live="assertive"
        aria-atomic="true"
        style={{
          position: 'absolute',
          width: 1,
          height: 1,
          margin: -1,
          padding: 0,
          overflow: 'hidden',
          clip: 'rect(0px, 0px, 0px, 0px)',
          whiteSpace: 'nowrap',
          border: 0,
        }}
      >
        {liveMessage}
      </div>
    </>
  );
}

export function Attribution({
  proOptions,
  position = 'bottom-right',
}: {
  proOptions?: ProOptions;
  position?: PanelPosition;
}) {
  if (proOptions?.hideAttribution) {
    return null;
  }
  return (
    <Panel position={position} className="wasm-flow__attribution">
      <a href="https://github.com/xyflow/xyflow" target="_blank" rel="noopener noreferrer">
        WasmFlow · Rust/WASM
      </a>
    </Panel>
  );
}
