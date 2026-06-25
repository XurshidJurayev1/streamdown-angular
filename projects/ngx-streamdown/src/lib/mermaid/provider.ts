import {
  EnvironmentProviders,
  makeEnvironmentProviders,
  provideEnvironmentInitializer,
} from '@angular/core';
import { CODE_LANGUAGE_COMPONENTS } from '../code-block/language-registry';
import { MermaidComponent } from './mermaid.component';

/**
 * Enables mermaid diagrams. Add `provideStreamdownMermaid()` in `app.config.ts`:
 *
 *   export const appConfig: ApplicationConfig = {
 *     providers: [provideStreamdownMermaid()],
 *   };
 *
 * This binds the `mermaid` language to the code-language registry, so ```mermaid code blocks
 * are rendered as SVG diagrams via `MermaidComponent`.
 */
export function provideStreamdownMermaid(): EnvironmentProviders {
  return makeEnvironmentProviders([
    provideEnvironmentInitializer(() => {
      CODE_LANGUAGE_COMPONENTS.set('mermaid', MermaidComponent);
    }),
  ]);
}
