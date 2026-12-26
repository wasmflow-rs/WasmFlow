import { isInputDOMNode } from '@wasmflow-rs/system';
import {
  computed,
  isRef,
  nextTick,
  onScopeDispose,
  shallowRef,
  toValue,
  watch,
  type MaybeRefOrGetter,
  type ShallowRef,
} from 'vue';
import {
  hasReliableModifierState,
  isModifierKey,
  isReleasedKeyCode,
  isReleasedModifierKey,
  parseKeyCombination,
  pressKey,
  releaseKey,
  releaseStaleModifierKeys,
  type ModifierKeyState,
} from '../utils/system-helpers';

export type KeyFilter = string | string[] | ((event: KeyboardEvent) => boolean);
type PressedKeys = Set<string>;
type KeyOrCode = 'key' | 'code';

export interface UseKeyPressOptions {
  target?: MaybeRefOrGetter<EventTarget | null | undefined>;
  actInsideInputWithModifier?: MaybeRefOrGetter<boolean>;
  preventDefault?: MaybeRefOrGetter<boolean>;
}

const defaultDoc = typeof document !== 'undefined' ? document : null;

function wasModifierPressed(event: KeyboardEvent): boolean {
  return event.ctrlKey || event.metaKey || event.shiftKey || event.altKey;
}

function isKeyMatch(
  pressedKey: string,
  keyCombination: string[],
  pressedKeys: Set<string>,
  releasedKeys: string[],
): boolean {
  if (keyCombination.length === 1) {
    return pressedKey === keyCombination[0];
  }
  const isReleased = releasedKeys.length > 0;
  return (
    (isReleased
      ? keyCombination.some((key) => releasedKeys.includes(key))
      : keyCombination.length === pressedKeys.size) &&
    keyCombination.every((key) => pressedKeys.has(key))
  );
}

function isPressedKeyCombination(keyCombinations: string[][], pressedKeys: PressedKeys): boolean {
  return keyCombinations.some(
    (keyCombination) =>
      (keyCombination.length === 1 || keyCombination.length === pressedKeys.size) &&
      keyCombination.every((key) => pressedKeys.has(key)),
  );
}

function parseKeyFilter(keyFilter: string | string[]): string[][] {
  return (Array.isArray(keyFilter) ? keyFilter : [keyFilter]).map((key) =>
    parseKeyCombination(key).map((k) => (k.trim() || k).toLowerCase()),
  );
}

function useKeyOrCode(code: string, keysToWatch: string | string[]): KeyOrCode {
  return keysToWatch.includes(code) ? 'code' : 'key';
}

function createKeyPredicate(
  keyFilter: string | string[],
  keyCombinations: string[][],
  pressedKeys: PressedKeys,
  keysByCode: Map<string, string>,
): (event: KeyboardEvent) => boolean {
  return (event: KeyboardEvent) => {
    if (!event.code && !event.key) {
      return false;
    }
    const keyOrCode = useKeyOrCode(event.code, keyFilter);
    const pressedKey = (event[keyOrCode] ?? '').toLowerCase();
    const releasedKeys = event.type === 'keyup' ? releaseKey(keysByCode, event.code, pressedKey) : [];

    if (releasedKeys.length === 0) {
      pressKey(pressedKeys, keysByCode, event.code, pressedKey);
    }

    const isMatch = keyCombinations.some((keyCombination) =>
      isKeyMatch(pressedKey, keyCombination, pressedKeys, releasedKeys),
    );

    releasedKeys.forEach((key) => pressedKeys.delete(key));

    if (event.type === 'keyup' && event.key === 'Meta') {
      pressedKeys.forEach((key) => {
        if (!isModifierKey(key) || isReleasedModifierKey(key, event)) {
          pressedKeys.delete(key);
        }
      });
      return true;
    }

    return isMatch;
  };
}

function resolveKeyFilter(
  filter: MaybeRefOrGetter<KeyFilter | boolean | null>,
): KeyFilter | boolean | null {
  if (isRef(filter)) {
    return filter.value;
  }
  if (typeof filter === 'function' && filter.length === 0) {
    return (filter as () => KeyFilter | boolean | null)();
  }
  return filter as KeyFilter | boolean | null;
}

/**
 * Pure native DOM key press tracker (zero `@vueuse/core`).
 */
export function useKeyPress(
  keyFilter: MaybeRefOrGetter<KeyFilter | boolean | null>,
  options?: UseKeyPressOptions,
): ShallowRef<boolean> {
  const target = computed(() => toValue(options?.target) ?? defaultDoc);
  const isPressed = shallowRef(resolveKeyFilter(keyFilter) === true);

  let modifierPressed = false;
  let isPressedAgain = false;
  const pressedKeys = new Set<string>();
  const keysByCode = new Map<string, string>();
  let keyCombinations: string[][] | null = null;

  const reset = () => {
    modifierPressed = false;
    pressedKeys.clear();
    keysByCode.clear();
    isPressed.value = resolveKeyFilter(keyFilter) === true;
  };

  const createKeyFilterFn = (filter: KeyFilter | boolean | null): ((event: KeyboardEvent) => boolean) => {
    keyCombinations = null;
    if (filter === null) {
      reset();
      return () => false;
    }
    if (typeof filter === 'boolean') {
      reset();
      isPressed.value = filter;
      return () => false;
    }
    if (Array.isArray(filter) || typeof filter === 'string') {
      keyCombinations = parseKeyFilter(filter);
      return createKeyPredicate(filter, keyCombinations, pressedKeys, keysByCode);
    }
    return filter;
  };

  let currentFilter = createKeyFilterFn(resolveKeyFilter(keyFilter));

  watch(
    () => resolveKeyFilter(keyFilter),
    (nextKeyFilter, previousKeyFilter) => {
      if (typeof previousKeyFilter === 'boolean' && typeof nextKeyFilter !== 'boolean') {
        reset();
      }
      currentFilter = createKeyFilterFn(nextKeyFilter);
    },
    { immediate: true },
  );

  const releaseStaleModifiers = (event: ModifierKeyState) => {
    const released = releaseStaleModifierKeys(pressedKeys, event);
    const filter = resolveKeyFilter(keyFilter);
    const isKeyCodeFilter = typeof filter === 'string' || Array.isArray(filter);
    const isReleased = released || (isKeyCodeFilter && isReleasedKeyCode(filter, event));

    if (
      isPressed.value &&
      isReleased &&
      !(keyCombinations && isPressedKeyCombination(keyCombinations, pressedKeys))
    ) {
      modifierPressed = false;
      isPressed.value = false;
    }
  };

  const onCaptureKeydown = (event: Event) => {
    const ke = event as KeyboardEvent;
    isPressedAgain = !ke.repeat && keysByCode.has(ke.code);
    releaseStaleModifiers(ke);
  };

  const onKeydown = (event: Event) => {
    const e = event as KeyboardEvent;
    if (!currentFilter(e)) {
      return;
    }
    const actInsideInputWithModifier = toValue(options?.actInsideInputWithModifier) ?? true;
    const preventDefault = toValue(options?.preventDefault) ?? true;

    modifierPressed = wasModifierPressed(e);
    const preventAction =
      (!modifierPressed || (modifierPressed && !actInsideInputWithModifier)) && isInputDOMNode(e);
    if (preventAction) {
      return;
    }

    const evtTarget = (e.composedPath?.()?.[0] || e.target) as Element | null;
    const isInteractiveElement = evtTarget?.nodeName === 'BUTTON' || evtTarget?.nodeName === 'A';
    if (preventDefault && (modifierPressed || !isInteractiveElement)) {
      e.preventDefault();
    }

    if (isPressedAgain && isPressed.value) {
      isPressed.value = false;
      void nextTick(() => {
        isPressed.value = true;
      });
    } else {
      isPressed.value = true;
    }
  };

  const onKeyup = (event: Event) => {
    const e = event as KeyboardEvent;
    if (!currentFilter(e)) {
      return;
    }
    const actInsideInputWithModifier = toValue(options?.actInsideInputWithModifier) ?? true;
    if (isPressed.value) {
      const preventAction =
        (!modifierPressed || (modifierPressed && !actInsideInputWithModifier)) && isInputDOMNode(e);
      if (preventAction) {
        return;
      }
      modifierPressed = false;
      isPressed.value = !!keyCombinations && isPressedKeyCombination(keyCombinations, pressedKeys);
    }
  };

  const onPointerOrWheel = (event: Event) => {
    if (hasReliableModifierState(event)) {
      releaseStaleModifiers(event);
    }
  };

  let attachedTarget: EventTarget | null = null;
  const detachTarget = () => {
    if (!attachedTarget) return;
    attachedTarget.removeEventListener('keydown', onCaptureKeydown, { capture: true });
    attachedTarget.removeEventListener('keydown', onKeydown);
    attachedTarget.removeEventListener('keyup', onKeyup);
    attachedTarget = null;
  };

  watch(
    target,
    (next) => {
      detachTarget();
      if (next) {
        next.addEventListener('keydown', onCaptureKeydown, { capture: true });
        next.addEventListener('keydown', onKeydown);
        next.addEventListener('keyup', onKeyup);
        attachedTarget = next;
      }
    },
    { immediate: true },
  );

  if (typeof window !== 'undefined') {
    window.addEventListener('blur', reset);
    window.addEventListener('contextmenu', reset);
    window.addEventListener('pointerdown', onPointerOrWheel, { capture: true, passive: true });
    window.addEventListener('wheel', onPointerOrWheel, { capture: true, passive: true });
  }

  onScopeDispose(() => {
    detachTarget();
    if (typeof window !== 'undefined') {
      window.removeEventListener('blur', reset);
      window.removeEventListener('contextmenu', reset);
      window.removeEventListener('pointerdown', onPointerOrWheel, { capture: true });
      window.removeEventListener('wheel', onPointerOrWheel, { capture: true });
    }
  });

  return isPressed;
}
