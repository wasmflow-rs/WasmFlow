import type { Dimensions, HandleBounds, HandleType, Position, SnapGrid, Transform } from '../types';

export type GetPointerPositionParams = {
  transform: Transform;
  snapGrid?: SnapGrid;
  snapToGrid?: boolean;
  containerBounds: DOMRect | null;
};

/** Reads rendered layout dimensions of a node element (independent of CSS zoom transform). */
export function getDimensions(node: HTMLElement): Dimensions {
  return {
    width: node.offsetWidth,
    height: node.offsetHeight,
  };
}

/** Measures all handles of `type` inside `nodeElement`, returning flow-relative bounds. */
export function getHandleBounds(
  type: HandleType,
  nodeElement: HTMLElement,
  nodeBounds: DOMRect,
  zoom: number,
  nodeId: string,
): HandleBounds[] | null {
  const handles = nodeElement.querySelectorAll(`.${type}`);
  if (!handles.length) {
    return null;
  }

  const invZoom = zoom === 0 ? 1 : 1 / zoom;
  return Array.from(handles).map((handle) => {
    const handleBounds = handle.getBoundingClientRect();
    const pos = (handle.getAttribute('data-handlepos') as Position | null) ?? ('bottom' as Position);
    return {
      id: handle.getAttribute('data-handleid') || null,
      nodeId,
      position: pos,
      type,
      x: (handleBounds.left - nodeBounds.left) * invZoom,
      y: (handleBounds.top - nodeBounds.top) * invZoom,
      width: handleBounds.width * invZoom,
      height: handleBounds.height * invZoom,
    };
  });
}

/** Returns the enclosing Document or ShadowRoot for an event target. */
export function getHostForElement(element: EventTarget | null): Document | ShadowRoot {
  const root = (element as Partial<HTMLElement> | null)?.getRootNode?.();
  if (root && (root instanceof Document || (typeof ShadowRoot !== 'undefined' && root instanceof ShadowRoot) || 'elementFromPoint' in root)) {
    return root as Document | ShadowRoot;
  }
  return document;
}

const INPUT_TAGS = new Set(['INPUT', 'SELECT', 'TEXTAREA']);

/** Returns `true` when focus/target is an editable form element. */
export function isInputDOMNode(event: KeyboardEvent): boolean {
  const target = (event.composedPath?.()?.[0] || event.target) as Element | null;
  if (!target || target.nodeType !== 1) {
    return false;
  }
  const isInput = INPUT_TAGS.has(target.nodeName) || target.hasAttribute?.('contenteditable');
  return isInput || Boolean(target.closest?.('.nokey'));
}

export type ModifierKeyState = Pick<MouseEvent, 'ctrlKey' | 'metaKey' | 'shiftKey' | 'altKey'>;

const modifierFlags: Record<string, keyof ModifierKeyState> = {
  control: 'ctrlKey',
  meta: 'metaKey',
  shift: 'shiftKey',
  alt: 'altKey',
};

const modifierKeyRegex = /^(control|meta|shift|alt)(left|right)?$/i;

function getModifier(key: string): string | undefined {
  return key.match(modifierKeyRegex)?.[1].toLowerCase();
}

export function parseKeyCombination(keyCombination: string): string[] {
  return keyCombination.replace(/\+/g, '\n').replace('\n\n', '\n+').split('\n');
}

export function isModifierKey(key: string): boolean {
  return modifierKeyRegex.test(key);
}

export function isReleasedModifierKey(key: string, event: ModifierKeyState): boolean {
  const modifier = getModifier(key);
  return Boolean(modifier) && !event[modifierFlags[modifier!]];
}

export function releaseStaleModifierKeys(pressedKeys: Set<string>, event: ModifierKeyState): boolean {
  let released = false;
  let metaReleased = false;

  pressedKeys.forEach((key) => {
    if (isReleasedModifierKey(key, event)) {
      pressedKeys.delete(key);
      released = true;
      metaReleased = metaReleased || getModifier(key) === 'meta';
    }
  });

  if (metaReleased) {
    pressedKeys.forEach((key) => {
      if (!isModifierKey(key)) {
        pressedKeys.delete(key);
      }
    });
  }

  return released;
}

export function pressKey(pressedKeys: Set<string>, keysByCode: Map<string, string>, code: string, key: string): void {
  const previousKey = keysByCode.get(code);
  if (previousKey !== undefined && previousKey !== key) {
    pressedKeys.delete(previousKey);
  }
  if (code) {
    keysByCode.set(code, key);
  }
  pressedKeys.add(key);
}

export function releaseKey(keysByCode: Map<string, string>, code: string, key: string): string[] {
  const previousKey = keysByCode.get(code);
  keysByCode.delete(code);
  return previousKey === undefined || previousKey === key ? [key] : [key, previousKey];
}

export function isReleasedKeyCode(keyCode: string | string[], event: ModifierKeyState): boolean {
  const keyCodes = Array.isArray(keyCode) ? keyCode : [keyCode];
  return (
    keyCodes.length > 0 &&
    keyCodes.every((kc) => parseKeyCombination(kc).some((key) => isReleasedModifierKey(key.trim(), event)))
  );
}

export function hasReliableModifierState(event: Event): boolean {
  return !('pointerType' in event) || (event as PointerEvent).pointerType === 'mouse';
}

/** Detects macOS user agent for trackpad pinch zoom heuristics. */
export function isMacOs(): boolean {
  return typeof navigator !== 'undefined' && navigator.userAgent.includes('Mac');
}

/** Parses a numeric pixel value or `"120px"` CSS length. */
export function parsePixelValue(value: unknown, fallback: number): number {
  if (typeof value === 'number' && Number.isFinite(value)) {
    return value;
  }
  if (typeof value === 'string') {
    const match = /^\s*(\d*\.?\d+)(px)?\s*$/.exec(value);
    if (match) {
      return Number(match[1]);
    }
  }
  return fallback;
}
