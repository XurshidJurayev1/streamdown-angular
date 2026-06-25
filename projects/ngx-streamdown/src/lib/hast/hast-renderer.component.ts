import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  OnDestroy,
  ViewContainerRef,
  ViewEncapsulation,
  effect,
  inject,
  input,
  viewChild,
} from '@angular/core';
import type { Root } from 'hast';
import { HastRendererService, RenderedNode } from './hast-renderer.service';
import { registerDefaultComponents } from '../register-components';
import { createCaret } from '../animate/caret';

/**
 * The entry point of the HAST renderer.
 *
 * When the `hast` input (Root) changes, it does not rebuild the whole tree — it
 * **diffs (reconciles)** against the previous render: only changed text/attributes/elements
 * are updated. During streaming this eliminates flicker, preserves scroll/selection, and updates
 * the `node` input of special components (code-block, table) without recreating them.
 */
@Component({
  selector: 'ngx-hast-renderer',
  standalone: true,
  template: `<div #host class="ngx-streamdown"></div>`,
  // Inline the CSS globally (None) so it also reaches the DOM elements created by
  // Renderer2 (Emulated scope does not work since they are not in the template).
  // Since it is scoped under `.ngx-streamdown` / component tags, it does not leak into the app.
  styleUrl: '../../styles/streamdown.css',
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HastRendererComponent implements OnDestroy {
  /** The HAST Root tree to render */
  readonly hast = input.required<Root>();
  /** Append a streaming caret (text cursor) at the end */
  readonly caret = input(false);

  private readonly hostRef = viewChild.required<ElementRef<HTMLElement>>('host');
  private readonly vcr = inject(ViewContainerRef);
  private readonly renderer = inject(HastRendererService);
  private rendered: RenderedNode[] = [];
  private caretEl: HTMLElement | null = null;

  constructor() {
    registerDefaultComponents(); // registers the pre/table/img components (once)
    // diff when hast/caret changes (effect tracks signals automatically)
    effect(() => {
      const root = this.hast();
      const showCaret = this.caret();
      const host = this.hostRef().nativeElement;

      this.removeCaret(); // remove the caret before diffing (it is not a hast node)
      this.rendered = this.renderer.reconcile(host, this.rendered, root.children, this.vcr);
      if (showCaret) {
        this.addCaret(host);
      }
    });
  }

  ngOnDestroy(): void {
    // clean up dynamic components (prevent memory leaks)
    this.renderer.destroyAll(this.rendered);
  }

  /** Appends the caret inside the last block element (inline) or to the host. */
  private addCaret(host: HTMLElement): void {
    const target = (host.lastElementChild as HTMLElement | null) ?? host;
    this.caretEl = createCaret();
    target.appendChild(this.caretEl);
  }

  /** Removes the existing caret from the DOM. */
  private removeCaret(): void {
    this.caretEl?.remove();
    this.caretEl = null;
  }
}
