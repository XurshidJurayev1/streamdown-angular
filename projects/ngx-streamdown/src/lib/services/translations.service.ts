import { EnvironmentProviders, Injectable, InjectionToken, inject, makeEnvironmentProviders } from '@angular/core';

/**
 * UI strings (i18n). Angular equivalent of Streamdown `translations-context.tsx`.
 * Can be partially or fully overridden via `provideStreamdownTranslations({...})`.
 */
export interface StreamdownTranslations {
  // code block
  copy: string;
  copied: string;
  download: string;
  // table
  copyMarkdown: string;
  copyCsv: string;
  downloadCsv: string;
  // link modal
  openLink: string;
  cancel: string;
  open: string;
  linkWarningTitle: string;
  linkWarningBody: string;
  // mermaid
  mermaidError: string;
  renderingDiagram: string;
  // image
  imageError: string;
}

/** Default (English) strings. */
export const DEFAULT_TRANSLATIONS: StreamdownTranslations = {
  copy: 'Copy',
  copied: 'Copied',
  download: 'Download',
  copyMarkdown: 'Copy MD',
  copyCsv: 'Copy CSV',
  downloadCsv: 'Download CSV',
  openLink: 'Open link',
  cancel: 'Cancel',
  open: 'Open',
  linkWarningTitle: 'Open external link?',
  linkWarningBody: 'You are about to open an external link:',
  mermaidError: 'Mermaid render error',
  renderingDiagram: 'Rendering diagram…',
  imageError: 'Failed to load image',
};

export const STREAMDOWN_TRANSLATIONS = new InjectionToken<Partial<StreamdownTranslations>>(
  'STREAMDOWN_TRANSLATIONS',
);

/** Components get UI strings through this service. */
@Injectable({ providedIn: 'root' })
export class TranslationsService {
  private readonly overrides = inject(STREAMDOWN_TRANSLATIONS, { optional: true }) ?? {};
  /** Merged strings (default + override). */
  readonly t: StreamdownTranslations = { ...DEFAULT_TRANSLATIONS, ...this.overrides };
}

/**
 * Overrides the UI strings (i18n). For example, in Uzbek:
 *   provideStreamdownTranslations({ copy: 'Nusxa', copied: 'Nusxalandi', download: 'Yuklab olish' })
 */
export function provideStreamdownTranslations(
  translations: Partial<StreamdownTranslations>,
): EnvironmentProviders {
  return makeEnvironmentProviders([
    { provide: STREAMDOWN_TRANSLATIONS, useValue: translations },
  ]);
}
