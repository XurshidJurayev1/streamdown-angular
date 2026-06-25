import {
  ChangeDetectionStrategy,
  Component,
  ComponentRef,
  ElementRef,
  OnDestroy,
  Renderer2,
  ViewContainerRef,
  effect,
  inject,
  input,
  signal,
  viewChild,
} from '@angular/core';
import type { Element } from 'hast';
import { HastRendererService } from '../hast/hast-renderer.service';
import { TranslationsService } from '../services/translations.service';
import { extractTableData, toCsv, toMarkdown } from './table-utils';

/**
 * Custom component bound to `table` HAST tags (`table` → this in COMPONENT_MAP).
 *
 * Operating principle (AVOIDING RECURSION):
 *   If we re-render the `table` node ITSELF, we get infinite recursion
 *   (because `table` is in COMPONENT_MAP). So we create the `<table>` DOM
 *   element ourselves with Renderer2 and render only the node's CHILDREN
 *   (thead/tbody/tr ...) into that element.
 *
 * Additionally, a small toolbar is added for copying the table as Markdown/CSV
 * and downloading it as CSV.
 */
@Component({
  selector: 'ngx-table',
  standalone: true,
  template: `
    <div class="sd-table">
      <div class="sd-table-toolbar">
        <button type="button" class="sd-table-btn" (click)="copyMarkdown()">
          📋 {{ t.copyMarkdown }}
        </button>
        <button type="button" class="sd-table-btn" (click)="copyCsv()">
          📋 {{ t.copyCsv }}
        </button>
        <button type="button" class="sd-table-btn" (click)="downloadCsv()">
          ⬇️ {{ t.downloadCsv }}
        </button>
        @if (copied()) {
          <span class="sd-table-msg">{{ copied() }}</span>
        }
      </div>
      <div #tableHost class="sd-table-scroll"></div>
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TableComponent implements OnDestroy {
  /** HAST `table` element node to render */
  readonly node = input.required<Element>();

  protected readonly t = inject(TranslationsService).t;

  /** Temporary "copied" message for a toolbar action (`null` when none) */
  readonly copied = signal<string | null>(null);

  // tableHost — target DOM element for imperatively building the `<table>`
  private readonly hostElRef = viewChild.required<ElementRef<HTMLElement>>('tableHost');

  private readonly vcr = inject(ViewContainerRef);
  private readonly renderer = inject(HastRendererService);
  private readonly renderer2 = inject(Renderer2);

  private refs: ComponentRef<unknown>[] = [];
  private builtTable: HTMLElement | null = null;
  private feedbackTimer: ReturnType<typeof setTimeout> | null = null;

  constructor() {
    // When node() changes, clear the old table and rebuild a new one
    effect(() => {
      const tableNode = this.node();
      const host = this.hostElRef().nativeElement;

      // clear the previous render (destroy ComponentRefs + remove DOM children)
      this.cleanup(host);

      // build the `<table>` ourselves — render the node's CHILDREN, not the node ITSELF
      const tableEl: HTMLElement = this.renderer2.createElement('table');
      this.renderer2.setAttribute(tableEl, 'class', 'sd-table-el');
      this.refs = this.renderer.renderNodes(tableNode.children, tableEl, this.vcr);
      this.renderer2.appendChild(host, tableEl);
      this.builtTable = tableEl;
    });
  }

  ngOnDestroy(): void {
    const host = this.hostElRef().nativeElement;
    this.cleanup(host);
    if (this.feedbackTimer !== null) {
      clearTimeout(this.feedbackTimer);
      this.feedbackTimer = null;
    }
  }

  /** Copies the Markdown representation of the table to the clipboard. */
  async copyMarkdown(): Promise<void> {
    await this.copyToClipboard(toMarkdown(extractTableData(this.node())), this.t.copied);
  }

  /** Copies the CSV representation of the table to the clipboard. */
  async copyCsv(): Promise<void> {
    await this.copyToClipboard(toCsv(extractTableData(this.node())), this.t.copied);
  }

  /** Downloads the table as a `table.csv` file (via Blob). */
  downloadCsv(): void {
    const csv = toCsv(extractTableData(this.node()));
    // add a BOM so Excel reads UTF-8 correctly
    const blob = new Blob(['﻿', csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = this.renderer2.createElement('a') as HTMLAnchorElement;
    a.href = url;
    a.download = 'table.csv';
    a.click();
    URL.revokeObjectURL(url);
    this.flashFeedback('Downloaded');
  }

  // ── internal ───────────────────────────────────────────────────────────

  /** Writes text to the clipboard and shows a temporary message (when the Clipboard API is available). */
  private async copyToClipboard(text: string, message: string): Promise<void> {
    try {
      await navigator.clipboard.writeText(text);
      this.flashFeedback(message);
    } catch {
      // if the clipboard is unavailable (old browser / SSR) — fail silently
      this.flashFeedback('Copy failed');
    }
  }

  /** Sets a temporary feedback message visible for ~2s. */
  private flashFeedback(message: string): void {
    this.copied.set(message);
    if (this.feedbackTimer !== null) {
      clearTimeout(this.feedbackTimer);
    }
    this.feedbackTimer = setTimeout(() => {
      this.copied.set(null);
      this.feedbackTimer = null;
    }, 2000);
  }

  /** Clears the built table and its ComponentRefs. */
  private cleanup(host: HTMLElement): void {
    if (this.builtTable) {
      this.renderer.clear(this.builtTable, this.refs);
      this.renderer2.removeChild(host, this.builtTable);
      this.builtTable = null;
    } else if (this.refs.length > 0) {
      for (const ref of this.refs) {
        ref.destroy();
      }
    }
    this.refs = [];
  }
}
