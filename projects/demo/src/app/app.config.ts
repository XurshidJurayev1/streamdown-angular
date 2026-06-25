import { ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';
import {
  provideStreamdownMermaid,
  provideStreamdownMath,
  provideStreamdownLinkSafety,
} from 'streamdown-angular';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    // optional plugins — mermaid diagrams and KaTeX math formulas
    provideStreamdownMermaid(),
    provideStreamdownMath(),
    // confirmation modal for external links (safety)
    provideStreamdownLinkSafety(),
    // no fade-in animation in the playground
    // UI strings default to English. To localize, add provideStreamdownTranslations({ ... }).
  ],
};
