import type { Element, ElementContent, RootContent } from 'hast';

/**
 * Element node + extra data (similar to React's `ExtraProps`).
 * Passed to dynamic components via `setInput('node', ...)`.
 */
export interface HastElementInput {
  node: Element;
}

/**
 * Child nodes the renderer iterates over.
 * Both `Root.children` (RootContent[]) and `Element.children` (ElementContent[])
 * fit into this union.
 */
export type HastChild = RootContent | ElementContent;
