import { defaultSchema } from 'rehype-sanitize';

/**
 * Additional tags allowed for KaTeX MathML/SVG output.
 * The MathML and SVG elements that rehype-katex produces, otherwise
 * rehype-sanitize would strip them.
 */
const KATEX_TAG_NAMES: readonly string[] = [
  'span',
  'div',
  'math',
  'semantics',
  'annotation',
  'mrow',
  'mi',
  'mo',
  'mn',
  'ms',
  'mtext',
  'msup',
  'msub',
  'msubsup',
  'mfrac',
  'msqrt',
  'mroot',
  'munder',
  'mover',
  'munderover',
  'mtable',
  'mtr',
  'mtd',
  'mspace',
  'mpadded',
  'mphantom',
  'menclose',
  'mstyle',
  'mglyph',
  'line',
  'svg',
  'path',
  'g',
];

// `defaultSchema` is loosely typed (the token expects `unknown`), so we
// cast it to a local type for convenient reading.
const base = defaultSchema as {
  attributes?: Record<string, unknown[]>;
  tagNames?: string[];
  [key: string]: unknown;
};

// Take the existing `attributes['*']` list and allow `className` and `style`
// (KaTeX uses inline styles) on all elements.
const baseWildcardAttributes = base.attributes?.['*'] ?? [];
const wildcardAttributes = [
  ...baseWildcardAttributes,
  'className',
  'class',
  'style',
  'ariaHidden',
  'aria-hidden',
];

// Merge the existing tagNames with the KaTeX tags and remove duplicates.
const baseTagNames = base.tagNames ?? [];
const tagNames = Array.from(new Set([...baseTagNames, ...KATEX_TAG_NAMES]));

/**
 * Sanitize schema that preserves KaTeX output.
 * A deeply extended copy of `defaultSchema`:
 *  - allows `className`/`style`/`aria-hidden` on all elements,
 *  - adds MathML + SVG (katex) tags to `tagNames`.
 * Loosely typed because the token expects `unknown`.
 */
export const katexSanitizeSchema: unknown = {
  ...base,
  attributes: {
    ...(base.attributes ?? {}),
    '*': wildcardAttributes,
  },
  tagNames,
};
