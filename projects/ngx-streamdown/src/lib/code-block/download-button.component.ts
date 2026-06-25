import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { DomSanitizer } from '@angular/platform-browser';
import { IconService } from '../services/icon.service';
import { TranslationsService } from '../services/translations.service';

/**
 * Small button that downloads code as a file.
 *
 * On click, a `Blob` is created from the text and the download is triggered via a
 * temporary `<a download>` (the object URL is revoked afterwards).
 */
@Component({
  selector: 'ngx-cb-download',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <button
      type="button"
      class="sd-btn"
      [attr.aria-label]="t.download"
      [attr.title]="t.download"
      (click)="download()"
    >
      <span [innerHTML]="downloadIcon"></span>
      <span>{{ t.download }}</span>
    </button>
  `,
})
export class DownloadButtonComponent {
  private readonly sanitizer = inject(DomSanitizer);
  protected readonly t = inject(TranslationsService).t;
  protected readonly downloadIcon = this.sanitizer.bypassSecurityTrustHtml(
    inject(IconService).icons.download,
  );

  /** Text to write to the file. */
  readonly text = input.required<string>();
  /** Name of the downloaded file. */
  readonly filename = input.required<string>();

  download(): void {
    const blob = new Blob([this.text()], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = this.filename();
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
    URL.revokeObjectURL(url);
  }
}
