import { marked } from 'marked';

/**
 * Splits markdown into top-level blocks (Streamdown `lib/parse-blocks.tsx`).
 *
 * The `marked` lexer breaks markdown into tokens; each token's `raw` text is one block.
 * This matters for streaming: only the changed (last) block re-renders, while the
 * rest stay unchanged thanks to `@for track $index` + OnPush.
 */
export function parseMarkdownIntoBlocks(markdown: string): string[] {
  if (!markdown) {
    return [];
  }
  const tokens = marked.lexer(markdown);
  return tokens.map((token) => token.raw);
}
