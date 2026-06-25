import { Injectable, InjectionToken, inject } from '@angular/core';
import { unified, type PluggableList, type Processor } from 'unified';
import remarkParse from 'remark-parse';
import remarkGfm from 'remark-gfm';
import remarkRehype from 'remark-rehype';
import rehypeRaw from 'rehype-raw';
import rehypeSanitize from 'rehype-sanitize';
import remend from 'remend';
import type { Root } from 'hast';

/**
 * Configuration that plugins add to the pipeline (math, cjk, ...).
 * `provideStreamdown*()` providers populate this token with `multi: true`.
 */
export interface StreamdownPipelineConfig {
  /** remark plugins added BEFORE remark-rehype (e.g. remark-math) */
  remarkPlugins?: PluggableList;
  /** rehype plugins added BEFORE rehype-sanitize (e.g. rehype-katex) */
  rehypePlugins?: PluggableList;
  /** Override the rehype-sanitize schema (e.g. to allow katex output) */
  sanitizeSchema?: unknown;
}

export const STREAMDOWN_PIPELINE = new InjectionToken<StreamdownPipelineConfig[]>(
  'STREAMDOWN_PIPELINE',
);

/**
 * Converts a markdown string into a HAST (HTML AST) tree.
 * Matches the Streamdown `lib/markdown.ts` pipeline, but extensible via plugins:
 *   remark-parse → remark-gfm → [remarkPlugins] → remark-rehype → rehype-raw
 *     → [rehypePlugins] → rehype-sanitize
 */
@Injectable({ providedIn: 'root' })
export class MarkdownService {
  // Plugin configurations provided via DI (math, ...). Empty if none.
  private readonly configs = inject(STREAMDOWN_PIPELINE, { optional: true }) ?? [];
  private readonly processor: Processor = this.build();

  /**
   * Markdown → HAST tree (sync). Uses `runSync` so each render is fast during streaming.
   * @param options.remend "close" incomplete markdown (default: true)
   */
  toHast(markdown: string, options?: { remend?: boolean }): Root {
    const source = options?.remend === false ? markdown : remend(markdown);
    const mdast = this.processor.parse(source);
    const hast = this.processor.runSync(mdast);
    return hast as unknown as Root;
  }

  /** Builds the pipeline with plugins (once). */
  private build(): Processor {
    const processor = unified().use(remarkParse).use(remarkGfm);
    for (const cfg of this.configs) {
      if (cfg.remarkPlugins) {
        processor.use(cfg.remarkPlugins);
      }
    }
    processor.use(remarkRehype, { allowDangerousHtml: true }).use(rehypeRaw);
    for (const cfg of this.configs) {
      if (cfg.rehypePlugins) {
        processor.use(cfg.rehypePlugins);
      }
    }
    const schema = this.configs.find((c) => c.sanitizeSchema)?.sanitizeSchema;
    processor.use(rehypeSanitize, schema as never);
    return processor as unknown as Processor;
  }
}
