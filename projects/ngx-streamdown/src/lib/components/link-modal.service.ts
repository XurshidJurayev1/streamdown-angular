import { EnvironmentProviders, Injectable, InjectionToken, makeEnvironmentProviders, signal } from '@angular/core';

/** Whether link safety is enabled (default: no). */
export const STREAMDOWN_LINK_SAFETY = new InjectionToken<boolean>('STREAMDOWN_LINK_SAFETY');

/**
 * Manages the confirmation modal shown when an external link is clicked.
 * Angular equivalent of the Streamdown `lib/link-modal.tsx` logic.
 */
@Injectable({ providedIn: 'root' })
export class LinkModalService {
  /** URL awaiting confirmation (modal is closed when null). */
  readonly pendingUrl = signal<string | null>(null);

  /** Opens the modal with the given URL. */
  request(url: string): void {
    this.pendingUrl.set(url);
  }

  /** Confirms: opens the link in a new window and closes the modal. */
  confirm(): void {
    const url = this.pendingUrl();
    if (url && typeof window !== 'undefined') {
      window.open(url, '_blank', 'noopener,noreferrer');
    }
    this.pendingUrl.set(null);
  }

  /** Cancels: closes the modal, the link is not opened. */
  cancel(): void {
    this.pendingUrl.set(null);
  }
}

/**
 * Enables the confirmation modal for external links (safety UX).
 * When enabled, clicking http(s) links first shows the modal.
 */
export function provideStreamdownLinkSafety(): EnvironmentProviders {
  return makeEnvironmentProviders([{ provide: STREAMDOWN_LINK_SAFETY, useValue: true }]);
}
