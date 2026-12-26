import { useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import {
  hasReliableModifierState,
  isInputDOMNode,
  isModifierKey,
  isReleasedModifierKey,
  parseKeyCombination,
  pressKey,
  releaseKey,
  releaseStaleModifierKeys,
  type KeyCode,
  type ModifierKeyState,
} from '@wasmflow-rs/system';

type Keys = string[];
type PressedKeys = Set<string>;
type KeyOrCode = 'key' | 'code';

export type UseKeyPressOptions = {
  target?: Window | Document | HTMLElement | ShadowRoot | null;
  actInsideInputWithModifier?: boolean;
  preventDefault?: boolean;
};

const defaultDoc = typeof window !== 'undefined' ? window : null;
const pointerListenerOptions: AddEventListenerOptions = { capture: true, passive: true };

/**
 * Tracks whether any of the specified keys or key combinations is currently pressed.
 * Uses `@wasmflow-rs/system` stale-modifier & combo helpers and respects Shadow DOM.
 */
export function useKeyPress(
  keyCode: KeyCode | null = null,
  options: UseKeyPressOptions = { target: defaultDoc, actInsideInputWithModifier: true },
): boolean {
  const [keyPressed, setKeyPressed] = useState(false);
  const modifierPressed = useRef(false);
  const pressedKeys = useRef<PressedKeys>(new Set());
  const keysByCode = useRef(new Map<string, string>());

  const [keyCodes, keysToWatch] = getKeyCodes(keyCode);
  const keyCodeKey = Array.isArray(keyCode) ? JSON.stringify(keyCode) : keyCode;
  const targetOption = options?.target;
  const actInsideInputWithModifier = options?.actInsideInputWithModifier ?? true;
  const preventDefault = options?.preventDefault;

  useEffect(() => {
    const target = targetOption !== undefined ? targetOption : defaultDoc;

    if (keyCode !== null) {
      const releaseStaleModifiers = (event: ModifierKeyState) => {
        if (
          releaseStaleModifierKeys(pressedKeys.current, event) &&
          !isMatchingKey(keyCodes, pressedKeys.current, false)
        ) {
          flushSync(() => setKeyPressed(false));
        }
      };

      const downHandler = (event: KeyboardEvent) => {
        releaseStaleModifiers(event);
        modifierPressed.current = event.ctrlKey || event.metaKey || event.shiftKey || event.altKey;
        const preventAction =
          (!modifierPressed.current || (modifierPressed.current && !actInsideInputWithModifier)) &&
          isInputDOMNode(event);

        if (preventAction) {
          return false;
        }
        const keyOrCode = getKeyOrCode(event.code, keysToWatch);
        const isPressedAgain = !event.repeat && keysByCode.current.has(event.code);
        pressKey(pressedKeys.current, keysByCode.current, event.code, event[keyOrCode]);

        if (isMatchingKey(keyCodes, pressedKeys.current, false)) {
          const eventTarget = (event.composedPath?.()?.[0] || event.target) as Element | null;
          const isInteractiveElement =
            eventTarget?.nodeName === 'BUTTON' || eventTarget?.nodeName === 'A';

          if (preventDefault !== false && (modifierPressed.current || !isInteractiveElement)) {
            event.preventDefault();
          }

          if (isPressedAgain) {
            flushSync(() => setKeyPressed(false));
          }

          setKeyPressed(true);
        }
        return undefined;
      };

      const upHandler = (event: KeyboardEvent) => {
        const keyOrCode = getKeyOrCode(event.code, keysToWatch);
        const releasedKeys = releaseKey(keysByCode.current, event.code, event[keyOrCode]);

        if (
          isMatchingKey(keyCodes, pressedKeys.current, true, releasedKeys) ||
          event.key === 'Meta'
        ) {
          pressedKeys.current.forEach((key) => {
            if (
              releasedKeys.includes(key) ||
              !isModifierKey(key) ||
              isReleasedModifierKey(key, event)
            ) {
              pressedKeys.current.delete(key);
            }
          });
          setKeyPressed(isMatchingKey(keyCodes, pressedKeys.current, false));
        } else {
          releasedKeys.forEach((key) => pressedKeys.current.delete(key));
        }

        modifierPressed.current = false;
      };

      const resetHandler = () => {
        pressedKeys.current.clear();
        keysByCode.current.clear();
        setKeyPressed(false);
      };

      const pointerHandler = (event: PointerEvent | WheelEvent) => {
        if (pressedKeys.current.size > 0 && hasReliableModifierState(event)) {
          releaseStaleModifiers(event);
        }
      };

      target?.addEventListener('keydown', downHandler as EventListenerOrEventListenerObject);
      target?.addEventListener('keyup', upHandler as EventListenerOrEventListenerObject);
      window.addEventListener('blur', resetHandler);
      window.addEventListener('contextmenu', resetHandler);
      window.addEventListener('pointerdown', pointerHandler, pointerListenerOptions);
      window.addEventListener('wheel', pointerHandler, pointerListenerOptions);

      return () => {
        target?.removeEventListener('keydown', downHandler as EventListenerOrEventListenerObject);
        target?.removeEventListener('keyup', upHandler as EventListenerOrEventListenerObject);
        window.removeEventListener('blur', resetHandler);
        window.removeEventListener('contextmenu', resetHandler);
        window.removeEventListener('pointerdown', pointerHandler, pointerListenerOptions);
        window.removeEventListener('wheel', pointerHandler, pointerListenerOptions);
      };
    }
    setKeyPressed(false);
    return undefined;
  }, [keyCodeKey, targetOption, actInsideInputWithModifier, preventDefault]);

  return keyPressed;
}

function getKeyCodes(keyCode: KeyCode | null): [Keys[], Keys] {
  if (keyCode !== null) {
    const keyCodeArr = Array.isArray(keyCode) ? keyCode : [keyCode];
    const keys = keyCodeArr.filter((kc) => typeof kc === 'string').map(parseKeyCombination);
    const keysFlat = keys.reduce((res: Keys, item) => res.concat(...item), []);
    return [keys, keysFlat];
  }
  return [[], []];
}

function isMatchingKey(
  keyCodes: Keys[],
  pressedKeys: PressedKeys,
  isUp: boolean,
  releasedKeys: Keys = [],
): boolean {
  return keyCodes
    .filter((keys) =>
      isUp ? keys.some((k) => releasedKeys.includes(k)) : keys.length === pressedKeys.size,
    )
    .some((keys) => keys.every((k) => pressedKeys.has(k)));
}

function getKeyOrCode(eventCode: string, keysToWatch: KeyCode): KeyOrCode {
  return keysToWatch.includes(eventCode) ? 'code' : 'key';
}
