import { Injectable } from '@angular/core';

/** The surface of the `shiki` module that we need (optional peer dependency). */
interface ShikiModule {
  codeToHtml: (code: string, options: ShikiOptions) => Promise<string>;
}

interface ShikiOptions {
  lang: string;
  themes: { light: string; dark: string };
}

/**
 * Service that syntax-highlights code via Shiki.
 *
 * `shiki` is an OPTIONAL peer dependency — so the dynamic `import()` is run
 * once (cached) inside a try/catch. If shiki is not installed, the import
 * fails, or the language is unknown, we fall back to a plain escaped
 * `<pre><code>`. This service NEVER throws.
 */
@Injectable({ providedIn: 'root' })
export class ShikiHighlighterService {
  /** Cached promise for loading the Shiki module once. */
  private shikiPromise: Promise<ShikiModule | null> | null = null;

  /**
   * Highlights `code` for the `lang` language and returns HTML.
   * On error, falls back to an escaped `<pre><code>`.
   */
  async highlight(code: string, lang: string): Promise<string> {
    const shiki = await this.loadShiki();
    if (!shiki) {
      return this.fallback(code);
    }

    try {
      return await shiki.codeToHtml(code, {
        lang,
        themes: { light: 'github-light', dark: 'github-dark' },
      });
    } catch {
      // unknown language or other error — safe fallback
      return this.fallback(code);
    }
  }

  // ── internal ─────────────────────────────────────────────────────────────────

  /** Lazily loads the Shiki module (once); returns `null` on failure. */
  private loadShiki(): Promise<ShikiModule | null> {
    if (!this.shikiPromise) {
      this.shikiPromise = (async (): Promise<ShikiModule | null> => {
        try {
          const mod = (await import('shiki')) as unknown as Partial<ShikiModule>;
          if (typeof mod.codeToHtml === 'function') {
            return { codeToHtml: mod.codeToHtml };
          }
          return null;
        } catch {
          // shiki not installed — fallback mode
          return null;
        }
      })();
    }
    return this.shikiPromise;
  }

  /** Plain escaped `<pre><code>` (XSS-safe fallback). */
  private fallback(code: string): string {
    return `<pre><code>${escapeHtml(code)}</code></pre>`;
  }
}

/** Escapes HTML special characters. */
function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}
