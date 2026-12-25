import type { KeyDefinition, KeyDefinitionObject } from '../types/general.js';

function normalizeKey(key: string): string {
  const lower = key.toLowerCase();
  if (lower === ' ') return 'space';
  if (lower === 'control') return 'ctrl';
  return lower;
}

function modifiersMatch(event: KeyboardEvent, def: KeyDefinitionObject): boolean {
  if (!def.modifier) return true;
  const mods = Array.isArray(def.modifier) ? def.modifier : [def.modifier];
  for (const mod of mods) {
    if (mod === 'ctrl' && !event.ctrlKey) return false;
    if (mod === 'meta' && !event.metaKey) return false;
    if (mod === 'shift' && !event.shiftKey) return false;
    if (mod === 'alt' && !event.altKey) return false;
  }
  return true;
}

export function normalizeKeyDefinitions(
  input: KeyDefinition | KeyDefinition[] | null | undefined,
): KeyDefinitionObject[] {
  if (!input) return [];
  const list = Array.isArray(input) ? input : [input];
  return list.map((item) => (typeof item === 'string' ? { key: item } : item));
}

export function matchesKeyDefinitions(
  event: KeyboardEvent,
  input: KeyDefinition | KeyDefinition[] | null | undefined,
): boolean {
  const defs = normalizeKeyDefinitions(input);
  if (!defs.length) return false;
  const evKey = normalizeKey(event.key);
  for (const def of defs) {
    const defKey = normalizeKey(def.key);
    if (defKey === 'meta' && (event.key === 'Meta' || event.metaKey)) return true;
    if (defKey === 'ctrl' && (event.key === 'Control' || event.ctrlKey)) return true;
    if (defKey === 'shift' && (event.key === 'Shift' || event.shiftKey)) return true;
    if (defKey === 'alt' && (event.key === 'Alt' || event.altKey)) return true;
    if (evKey === defKey && modifiersMatch(event, def)) {
      return true;
    }
  }
  return false;
}

export function isModifierReleased(
  event: KeyboardEvent,
  input: KeyDefinition | KeyDefinition[] | null | undefined,
): boolean {
  const defs = normalizeKeyDefinitions(input);
  if (!defs.length) return false;
  const evKey = normalizeKey(event.key);
  return defs.some((def) => normalizeKey(def.key) === evKey);
}
