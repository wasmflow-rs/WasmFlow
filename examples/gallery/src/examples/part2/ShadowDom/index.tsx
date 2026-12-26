import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { WasmFlow, type ColorMode, type Node } from '@wasmflow-rs/react';

const nodes: Node[] = [{ id: 'a', position: { x: 40, y: 40 }, data: { label: 'Node A' } }];

const FALLBACK_SHADOW_CSS = `
:host {
  display: block;
  width: 100%;
  height: 100%;
  --xy-theme-primary: #ff0073;
}
.wf-p2-shadow-mount {
  width: 100%;
  height: 100%;
}
.wasm-flow {
  position: relative;
  width: 100%;
  height: 100%;
  overflow: hidden;
  direction: ltr;
  color-scheme: light dark;
}
.wasm-flow.dark {
  color-scheme: dark;
  background-color: #101012;
  color: #f8f8f8;
}
.wasm-flow.light {
  color-scheme: light;
  background-color: #f7f9fb;
  color: #111827;
}
.wasm-flow__container {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
}
.wasm-flow__viewport {
  transform-origin: 0 0;
  z-index: 2;
  pointer-events: none;
}
.wasm-flow__nodes {
  pointer-events: none;
  transform-origin: 0 0;
}
.wasm-flow__node {
  position: absolute;
  box-sizing: border-box;
  pointer-events: all;
  user-select: none;
  padding: 10px;
  font-size: 12px;
  text-align: center;
  border-radius: 8px;
  border: 1px solid light-dark(#ededed, #303238);
  background-color: light-dark(#ffffff, #1a1b1e);
  color: light-dark(#111827, #f8f8f8);
}
.wasm-flow__handle {
  position: absolute;
  width: 6px;
  height: 6px;
  border-radius: 100%;
  border: 1px solid light-dark(#aaaaaa, #5a5d66);
  background-color: light-dark(#ffffff, #141519);
}
`;

function ruleMatchesWasmFlow(rule: CSSRule): boolean {
  if (typeof CSSStyleRule !== 'undefined' && rule instanceof CSSStyleRule) {
    return (
      rule.selectorText.includes('.wasm-flow') ||
      rule.selectorText.includes(':root') ||
      rule.cssText.includes('--xy-')
    );
  }
  if (typeof CSSKeyframesRule !== 'undefined' && rule instanceof CSSKeyframesRule) {
    return rule.name === 'dashdraw' || rule.name.includes('wasm-flow');
  }
  return rule.cssText.includes('.wasm-flow') || rule.cssText.includes('--xy-');
}

function collectWasmFlowCssFromRuleList(rules: CSSRuleList, output: string[]): void {
  for (let i = 0; i < rules.length; i++) {
    const rule = rules[i];
    if (typeof CSSGroupingRule !== 'undefined' && rule instanceof CSSGroupingRule) {
      const nested: string[] = [];
      collectWasmFlowCssFromRuleList(rule.cssRules, nested);
      if (nested.length > 0) {
        output.push(rule.cssText.replace(/:root\b/g, ':host'));
      }
      continue;
    }
    if (ruleMatchesWasmFlow(rule)) {
      const rewritten = rule.cssText.replace(/:root\b/g, ':host');
      output.push(rewritten);
    }
  }
}

function collectWasmFlowStyles(): string {
  const chunks: string[] = [FALLBACK_SHADOW_CSS];

  try {
    const sheets = Array.from(document.styleSheets);
    for (const sheet of sheets) {
      try {
        const rules = sheet.cssRules;
        if (!rules) {
          continue;
        }
        collectWasmFlowCssFromRuleList(rules, chunks);
      } catch {
        // Cross-origin or unreadable stylesheet; skip safely.
      }
    }
  } catch {
    // Fallback CSS is already included.
  }

  return chunks.join('\n');
}

export default function ShadowDom({ colorMode }: { colorMode: ColorMode }) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const [mountEl, setMountEl] = useState<HTMLDivElement | null>(null);
  const [lastClick, setLastClick] = useState('No clicks');

  useEffect(() => {
    const host = hostRef.current;
    if (!host) {
      return;
    }

    const shadowRoot = host.shadowRoot ?? host.attachShadow({ mode: 'open' });

    let styleEl = shadowRoot.querySelector('style[data-wf-shadow-styles="true"]') as HTMLStyleElement | null;
    if (!styleEl) {
      styleEl = document.createElement('style');
      styleEl.setAttribute('data-wf-shadow-styles', 'true');
      shadowRoot.appendChild(styleEl);
    }
    styleEl.textContent = collectWasmFlowStyles();

    let nextMount = shadowRoot.querySelector('div[data-wf-shadow-mount="true"]') as HTMLDivElement | null;
    if (!nextMount) {
      nextMount = document.createElement('div');
      nextMount.setAttribute('data-wf-shadow-mount', 'true');
      nextMount.className = 'wf-p2-shadow-mount';
      shadowRoot.appendChild(nextMount);
    }
    setMountEl(nextMount);
  }, []);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', width: '100%', height: '100%' }}>
      <output
        data-testid="last-click"
        style={{
          padding: '6px 12px',
          fontSize: 12,
          borderBottom: colorMode === 'dark' ? '1px solid #303238' : '1px solid #e5e7eb',
        }}
      >
        Last click: {lastClick}
      </output>
      <div style={{ flex: 1, minHeight: 0, width: '100%' }}>
        <div ref={hostRef} style={{ width: '100%', height: '100%', display: 'block' }} />
      </div>
      {mountEl &&
        createPortal(
          <WasmFlow
            defaultNodes={nodes}
            nodeDragThreshold={20}
            colorMode={colorMode}
            onNodeClick={(_, node) => setLastClick(`Node ${node.id}`)}
            onPaneClick={() => setLastClick('Pane')}
          />,
          mountEl,
        )}
    </div>
  );
}
