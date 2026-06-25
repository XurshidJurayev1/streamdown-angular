import {
  ChangeDetectionStrategy,
  Component,
  OnDestroy,
  inject,
  signal,
  input,
} from '@angular/core';
import { DomSanitizer } from '@angular/platform-browser';
import { IconService } from '../services/icon.service';
import { TranslationsService } from '../services/translations.service';

/**
 * Small button that copies code to the clipboard.
 *
 * On click, `navigator.clipboard.writeText(text())` is called and it briefly
 * switches to the "copied" state (signal + setTimeout). The timeout is cleared in
 * `ngOnDestroy`. Text (i18n) comes from `TranslationsService`, the icon from `IconService`.
 */
@Component({
  selector: 'ngx-cb-copy',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <button
      type="button"
      class="sd-btn"
      [attr.aria-label]="copied() ? t.copied : t.copy"
      [attr.title]="copied() ? t.copied : t.copy"
      (click)="copy()"
    >
      <span [innerHTML]="copied() ? checkIcon : copyIcon"></span>
      <span>{{ copied() ? t.copied : t.copy }}</span>
    </button>
  `,
})
export class CopyButtonComponent implements OnDestroy {
  /** Text to copy to the clipboard. */
  readonly text = input.required<string>();

  protected readonly copied = signal(false);

  private readonly sanitizer = inject(DomSanitizer);
  private readonly icons = inject(IconService).icons;
  protected readonly t = inject(TranslationsService).t;
  protected readonly copyIcon = this.sanitizer.bypassSecurityTrustHtml(this.icons.copy);
  protected readonly checkIcon = this.sanitizer.bypassSecurityTrustHtml(this.icons.check);

  private timeoutId: ReturnType<typeof setTimeout> | null = null;

  async copy(): Promise<void> {
    try {
      await navigator.clipboard.writeText(this.text());
      this.copied.set(true);
      this.clearTimer();
      this.timeoutId = setTimeout(() => this.copied.set(false), 2000);
    } catch {
      // clipboard unavailable / permission denied — silently ignore
    }
  }

  ngOnDestroy(): void {
    this.clearTimer();
  }

  private clearTimer(): void {
    if (this.timeoutId !== null) {
      clearTimeout(this.timeoutId);
      this.timeoutId = null;
    }
  }
}
