import { useEffect, useState } from 'react';
import { isInputDOMNode, type KeyCode } from '@wasmflow/system';

export type UseKeyPressOptions = {
  target?: EventTarget | null;
  actInsideInputWithModifier?: boolean;
};

function matchesPattern(e: KeyboardEvent, pattern: string): boolean {
  const k = e.key.toLowerCase();
  const c = e.code.toLowerCase();
  if (pattern.includes('+')) {
    const parts = pattern.split('+').map((p) => p.trim());
    const main = parts[parts.length - 1];
    const needMod = parts.includes('meta') || parts.includes('ctrl') || parts.includes('control');
    const needMeta = parts.includes('meta') && !parts.includes('ctrl') && !parts.includes('control');
    const needCtrl = (parts.includes('ctrl') || parts.includes('control')) && !parts.includes('meta');
    const needShift = parts.includes('shift');
    const needAlt = parts.includes('alt');
    const mainMatches = k === main || c === main || (main === 'space' && (k === ' ' || c === 'space'));
    if (!mainMatches) {
      return false;
    }
    if (needMeta && !e.metaKey) {
      return false;
    }
    if (needCtrl && !e.ctrlKey) {
      return false;
    }
    if (needMod && !needMeta && !needCtrl && !(e.metaKey || e.ctrlKey)) {
      return false;
    }
    if (needShift && !e.shiftKey) {
      return false;
    }
    if (needAlt && !e.altKey) {
      return false;
    }
    return true;
  }
  return k === pattern || c === pattern || (pattern === 'space' && (k === ' ' || c === 'space'));
}

/**
 * Returns `true` while any of the specified keys or key combinations is pressed.
 * Respects Shadow DOM via `isInputDOMNode` (`composedPath`).
 */
export function useKeyPress(
  keyCode?: KeyCode | null,
  options?: UseKeyPressOptions,
): boolean {
  const [pressed, setPressed] = useState(false);
  const keySignature = Array.isArray(keyCode) ? keyCode.join(',') : (keyCode ?? '');
  const targetOption = options?.target;
  const actInsideInputWithModifier = options?.actInsideInputWithModifier ?? true;

  useEffect(() => {
    if (!keyCode || (Array.isArray(keyCode) && keyCode.length === 0)) {
      setPressed(false);
      return;
    }
    const patterns = (Array.isArray(keyCode) ? keyCode : [keyCode]).map((k) => k.toLowerCase());
    const target =
      targetOption !== undefined
        ? targetOption
        : typeof window !== 'undefined'
          ? window
          : null;
    if (!target) {
      return;
    }

    const down = (ev: Event) => {
      const e = ev as KeyboardEvent;
      if (isInputDOMNode(e) && !(actInsideInputWithModifier && (e.metaKey || e.ctrlKey))) {
        return;
      }
      if (patterns.some((p) => matchesPattern(e, p))) {
        setPressed(true);
      }
    };
    const up = (ev: Event) => {
      const e = ev as KeyboardEvent;
      if (
        patterns.some((p) => matchesPattern(e, p)) ||
        e.key === 'Meta' ||
        e.key === 'Control' ||
        e.key === 'Shift' ||
        e.key === 'Alt'
      ) {
        setPressed(false);
      }
    };
    const blur = () => setPressed(false);

    target.addEventListener('keydown', down);
    target.addEventListener('keyup', up);
    if (typeof window !== 'undefined') {
      window.addEventListener('blur', blur);
    }
    return () => {
      target.removeEventListener('keydown', down);
      target.removeEventListener('keyup', up);
      if (typeof window !== 'undefined') {
        window.removeEventListener('blur', blur);
      }
    };
  }, [keySignature, targetOption, actInsideInputWithModifier]);

  return pressed;
}
