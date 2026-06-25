import type { Type } from '@angular/core';

/**
 * Language (lowercase) → component registry.
 *
 * Optional plugins (e.g. `mermaid`) can "claim" a specific code language:
 * if a component is registered for that language, `CodeBlockComponent` creates
 * that component instead of highlighting with Shiki.
 *
 * A registered component MUST accept a `code: string` (raw code) input.
 */
export const CODE_LANGUAGE_COMPONENTS = new Map<string, Type<unknown>>();
