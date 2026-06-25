import type { Type } from '@angular/core';
import { clsx, type ClassValue } from 'clsx';

/**
 * Merges class values into a single string (Streamdown `cn`).
 * Accepts array/object/conditional values: `cn('a', cond && 'b', ['c'])`.
 * (No Tailwind needed — styles now live as plain CSS in `streamdown.css`.)
 */
export function cn(...inputs: ClassValue[]): string {
  return clsx(inputs);
}

/**
 * HTML tagName → extra class. Empty (default) — because all typography is
 * provided via element selectors in `streamdown.css` (`.ngx-streamdown h1` ...) and
 * inlined automatically into `HastRendererComponent` (no Tailwind needed).
 *
 * Users can add their own extra classes for tags here, for example:
 *   ELEMENT_CLASSES['h1'] = 'my-heading';
 * This value is merged with the element's own `className` via `cn()`.
 */
export const ELEMENT_CLASSES: Record<string, string> = {};

/**
 * Tags that require a dedicated Angular component (tagName → component class).
 * Currently empty; in later stages `pre` → CodeBlock, `table` → Table will be added.
 * Tags not in this map are rendered as generic DOM elements.
 */
export const COMPONENT_MAP = new Map<string, Type<unknown>>();
