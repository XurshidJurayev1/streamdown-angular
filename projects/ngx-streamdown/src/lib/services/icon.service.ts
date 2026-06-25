import { EnvironmentProviders, Injectable, InjectionToken, inject, makeEnvironmentProviders } from '@angular/core';

/**
 * Icons (inline SVG strings). Equivalent of Streamdown `icon-context.tsx`.
 * Each value is a full `<svg>...</svg>` string. Override with your own icons
 * via `provideStreamdownIcons({...})` (e.g. lucide/heroicons).
 */
export interface StreamdownIcons {
  copy: string;
  check: string;
  download: string;
  externalLink: string;
  close: string;
  chevronDown: string;
}

const svg = (paths: string): string =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths}</svg>`;

/** Default icons (minimal SVG in lucide style). */
export const DEFAULT_ICONS: StreamdownIcons = {
  copy: svg(
    '<rect x="9" y="9" width="13" height="13" rx="2" ry="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>',
  ),
  check: svg('<polyline points="20 6 9 17 4 12"/>'),
  download: svg(
    '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/>',
  ),
  externalLink: svg(
    '<path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/>',
  ),
  close: svg('<line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>'),
  chevronDown: svg('<polyline points="6 9 12 15 18 9"/>'),
};

export const STREAMDOWN_ICONS = new InjectionToken<Partial<StreamdownIcons>>('STREAMDOWN_ICONS');

/** Components get icons through this service. */
@Injectable({ providedIn: 'root' })
export class IconService {
  private readonly overrides = inject(STREAMDOWN_ICONS, { optional: true }) ?? {};
  /** Merged icons (default + override). */
  readonly icons: StreamdownIcons = { ...DEFAULT_ICONS, ...this.overrides };
}

/** Overrides the icons. */
export function provideStreamdownIcons(icons: Partial<StreamdownIcons>): EnvironmentProviders {
  return makeEnvironmentProviders([{ provide: STREAMDOWN_ICONS, useValue: icons }]);
}
