import { ChangeDetectionStrategy, Component, computed, inject, input, signal } from '@angular/core';
import type { Element } from 'hast';
import { TranslationsService } from '../services/translations.service';

/**
 * Component for markdown images (`img`). Equivalent of Streamdown `lib/image.tsx`.
 *
 * Bound to the `img` tag in COMPONENT_MAP. Comes with a loading skeleton, error state and
 * lazy-loading. The `node` input is the hast `img` element node.
 */
@Component({
  selector: 'ngx-image',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (errored()) {
      <span class="sd-img-error">🖼 {{ t.imageError }}</span>
    } @else {
      @if (!loaded()) {
        <span class="sd-img-skeleton"></span>
      }
      <img
        [src]="src()"
        [alt]="alt()"
        [attr.title]="title()"
        loading="lazy"
        class="sd-img"
        [class.sd-img--hidden]="!loaded()"
        (load)="loaded.set(true)"
        (error)="errored.set(true)"
      />
    }
  `,
})
export class ImageComponent {
  /** hast `img` element node */
  readonly node = input.required<Element>();

  protected readonly t = inject(TranslationsService).t;
  protected readonly loaded = signal(false);
  protected readonly errored = signal(false);

  protected readonly src = computed(() => this.prop('src'));
  protected readonly alt = computed(() => this.prop('alt'));
  protected readonly title = computed(() => this.prop('title') || null);

  private prop(name: string): string {
    const value = this.node().properties?.[name];
    return typeof value === 'string' ? value : '';
  }
}
