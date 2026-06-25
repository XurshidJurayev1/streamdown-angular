/**
 * Detects text direction (Streamdown `lib/detect-direction.ts`).
 * Returns 'rtl' if RTL characters (Arabic, Hebrew, Persian) are present, otherwise 'ltr'.
 */
const RTL_CHARS =
  /[֑-߿܀-ݏހ-޿ࢠ-ࣿיִ-﷽ﹰ-ﻼ]/;

export function detectDirection(text: string): 'rtl' | 'ltr' {
  return RTL_CHARS.test(text) ? 'rtl' : 'ltr';
}
