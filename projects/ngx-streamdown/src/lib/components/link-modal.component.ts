import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { LinkModalService } from './link-modal.service';
import { TranslationsService } from '../services/translations.service';

/**
 * External link confirmation modal. Added to the `StreamdownComponent` template and
 * shown when `LinkModalService.pendingUrl` is set. Otherwise renders nothing.
 */
@Component({
  selector: 'ngx-link-modal',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (url(); as link) {
      <div class="sd-modal-overlay" (click)="cancel()">
        <div class="sd-modal" (click)="$event.stopPropagation()">
          <h3 class="sd-modal-title">{{ t.linkWarningTitle }}</h3>
          <p class="sd-modal-body">{{ t.linkWarningBody }}</p>
          <p class="sd-modal-url">{{ link }}</p>
          <div class="sd-modal-actions">
            <button type="button" class="sd-modal-btn" (click)="cancel()">
              {{ t.cancel }}
            </button>
            <button type="button" class="sd-modal-btn sd-modal-btn--primary" (click)="confirm()">
              {{ t.open }}
            </button>
          </div>
        </div>
      </div>
    }
  `,
})
export class LinkModalComponent {
  private readonly svc = inject(LinkModalService);
  protected readonly t = inject(TranslationsService).t;
  protected readonly url = this.svc.pendingUrl;

  confirm(): void {
    this.svc.confirm();
  }
  cancel(): void {
    this.svc.cancel();
  }
}
