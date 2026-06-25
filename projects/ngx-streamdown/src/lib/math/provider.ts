import { EnvironmentProviders, makeEnvironmentProviders } from '@angular/core';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
import { STREAMDOWN_PIPELINE, type StreamdownPipelineConfig } from '../markdown.service';
import { katexSanitizeSchema } from './sanitize-schema';

/**
 * Enables KaTeX math formulas ($inline$ and $$block$$).
 * IMPORTANT: the consuming app MUST import `katex/dist/katex.min.css`.
 */
export function provideStreamdownMath(): EnvironmentProviders {
  const config: StreamdownPipelineConfig = {
    remarkPlugins: [remarkMath],
    rehypePlugins: [rehypeKatex],
    sanitizeSchema: katexSanitizeSchema,
  };
  return makeEnvironmentProviders([
    { provide: STREAMDOWN_PIPELINE, multi: true, useValue: config },
  ]);
}
