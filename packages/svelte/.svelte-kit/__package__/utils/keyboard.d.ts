import type { KeyDefinition, KeyDefinitionObject } from '../types/general.js';
export declare function normalizeKeyDefinitions(input: KeyDefinition | KeyDefinition[] | null | undefined): KeyDefinitionObject[];
export declare function matchesKeyDefinitions(event: KeyboardEvent, input: KeyDefinition | KeyDefinition[] | null | undefined): boolean;
export declare function isModifierReleased(event: KeyboardEvent, input: KeyDefinition | KeyDefinition[] | null | undefined): boolean;
//# sourceMappingURL=keyboard.d.ts.map