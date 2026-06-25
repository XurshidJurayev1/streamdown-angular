/*
 * ngx-streamdown — Angular port of the Vercel Streamdown (React) library.
 *
 * Original source: github.com/vercel/streamdown (Apache-2.0, Copyright 2023 Vercel, Inc.)
 * Public API surface of ngx-streamdown.
 */

// ── main public component ───────────────────────────────────────────────────
export { StreamdownComponent } from './lib/streamdown.component';
export { BlockComponent } from './lib/block.component';

// ── markdown → HAST pipeline ────────────────────────────────────────────────
export {
  MarkdownService,
  STREAMDOWN_PIPELINE,
  type StreamdownPipelineConfig,
} from './lib/markdown.service';

// ── HAST renderer (core, with diffing) ──────────────────────────────────────
export { HastRendererComponent } from './lib/hast/hast-renderer.component';
export {
  HastRendererService,
  STREAMDOWN_ANIMATE,
  type RenderedNode,
} from './lib/hast/hast-renderer.service';
export { HastElementComponent } from './lib/hast/element.component';
export { ELEMENT_CLASSES, COMPONENT_MAP, cn } from './lib/hast/component-map';

// ── animation (fade-in) ─────────────────────────────────────────────────────
export { provideStreamdownAnimation } from './lib/animate/animate.provider';

// ── core utilities (framework-agnostic) ─────────────────────────────────────
export { parseMarkdownIntoBlocks } from './lib/core/parse-blocks';
export { detectDirection } from './lib/core/detect-direction';

// ── code block (Shiki) ──────────────────────────────────────────────────────
export { CodeBlockComponent } from './lib/code-block/code-block.component';
export { ShikiHighlighterService } from './lib/code-block/shiki-highlighter.service';
export { CODE_LANGUAGE_COMPONENTS } from './lib/code-block/language-registry';
export { extractCodeInfo, languageToExtension } from './lib/code-block/code-block-utils';

// ── table (copy/download) ───────────────────────────────────────────────────
export { TableComponent } from './lib/table/table.component';
export { extractTableData, toCsv, toTsv, toMarkdown } from './lib/table/table-utils';

// ── optional plugins (providers) ────────────────────────────────────────────
export { MermaidComponent } from './lib/mermaid/mermaid.component';
export { provideStreamdownMermaid } from './lib/mermaid/provider';
export { provideStreamdownMath } from './lib/math/provider';
export { katexSanitizeSchema } from './lib/math/sanitize-schema';

// ── services: i18n / icon / prefix (React Context → Angular DI) ──────────────
export {
  TranslationsService,
  provideStreamdownTranslations,
  DEFAULT_TRANSLATIONS,
  STREAMDOWN_TRANSLATIONS,
  type StreamdownTranslations,
} from './lib/services/translations.service';
export {
  IconService,
  provideStreamdownIcons,
  DEFAULT_ICONS,
  STREAMDOWN_ICONS,
  type StreamdownIcons,
} from './lib/services/icon.service';
export {
  PrefixService,
  provideStreamdownPrefix,
  STREAMDOWN_PREFIX,
} from './lib/services/prefix.service';

// ── images and link safety ──────────────────────────────────────────────────
export { ImageComponent } from './lib/components/image.component';
export { LinkModalComponent } from './lib/components/link-modal.component';
export {
  LinkModalService,
  provideStreamdownLinkSafety,
  STREAMDOWN_LINK_SAFETY,
} from './lib/components/link-modal.service';

// ── types ───────────────────────────────────────────────────────────────────
export type { HastElementInput, HastChild } from './lib/types';
export type { CodeInfo } from './lib/code-block/code-block-utils';
