import {
  ChangeDetectionStrategy,
  Component,
  ComponentRef,
  ElementRef,
  OnDestroy,
  ViewContainerRef,
  computed,
  effect,
  inject,
  input,
  signal,
  viewChild,
} from '@angular/core';
import { DomSanitizer, type SafeHtml } from '@angular/platform-browser';
import type { Element } from 'hast';
import { extractCodeInfo, languageToExtension } from './code-block-utils';
import { CODE_LANGUAGE_COMPONENTS } from './language-registry';
import { ShikiHighlighterService } from './shiki-highlighter.service';
import { CopyButtonComponent } from './copy-button.component';
import { DownloadButtonComponent } from './download-button.component';

/**
 * MAIN component that renders a Markdown code block (`<pre>`).
 *
 * In COMPONENT_MAP this component is bound to the `pre` tag; the renderer
 * calls `setInput('node', preElement)`.
 *
 * Logic:
 *  1) First look up a component by language in `CODE_LANGUAGE_COMPONENTS`
 *     (e.g. `mermaid`). If found, create it, pass the `code` input,
 *     place it into the body and do NOT run Shiki.
 *  2) Otherwise, show the code card: header (language + copy/download) and
 *     body (Shiki output). Until highlighting is ready, plain escaped
 *     code is shown (so it appears immediately during streaming).
 */
@Component({
  selector: 'ngx-code-block',
  standalone: true,
  imports: [CopyButtonComponent, DownloadButtonComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (!hasRegisteredComponent()) {
      <div class="sd-codeblock">
        <!-- header bar -->
        <div class="sd-codeblock-header">
          <span class="sd-codeblock-lang">{{ language() }}</span>
          <span class="sd-codeblock-actions">
            <ngx-cb-copy [text]="code()" />
            <ngx-cb-download [text]="code()" [filename]="downloadName()" />
          </span>
        </div>

        <!-- body: Shiki output or (until loaded) plain escaped code -->
        <div class="sd-codeblock-body">
          @if (highlighted(); as html) {
            <div [innerHTML]="html"></div>
          } @else {
            <pre><code>{{ code() }}</code></pre>
          }
        </div>
      </div>
    }

    <!-- registered language component (e.g. mermaid) is placed here -->
    <div #pluginHost></div>
  `,
})
export class CodeBlockComponent implements OnDestroy {
  /** The `<pre>` HAST element to render. */
  readonly node = input.required<Element>();

  private readonly vcr = inject(ViewContainerRef);
  private readonly highlighter = inject(ShikiHighlighterService);
  private readonly sanitizer = inject(DomSanitizer);

  /** Host where the plugin component is placed (for registered languages). */
  private readonly pluginHost =
    viewChild.required<ElementRef<HTMLElement>>('pluginHost');

  /** Created plugin ComponentRefs (for cleanup). */
  private pluginRefs: ComponentRef<unknown>[] = [];

  /** Code block info: {code, language}. */
  protected readonly info = computed(() => extractCodeInfo(this.node()));
  protected readonly code = computed(() => this.info().code);
  protected readonly language = computed(() => this.info().language);

  /** Name of the downloadable file (e.g. `code.ts`). */
  protected readonly downloadName = computed(
    () => `code.${languageToExtension(this.language())}`,
  );

  /** Is a dedicated component registered for this language? */
  protected readonly hasRegisteredComponent = computed(() =>
    CODE_LANGUAGE_COMPONENTS.has(this.language()),
  );

  /** Shiki-highlighted, sanitized HTML (null until loaded). */
  protected readonly highlighted = signal<SafeHtml | null>(null);

  constructor() {
    // Create/update the registered language component (such as mermaid).
    effect(() => {
      const lang = this.language();
      const codeText = this.code();
      const Cmp = CODE_LANGUAGE_COMPONENTS.get(lang);

      // each time, dispose the previous plugin components
      this.disposePlugins();

      if (Cmp) {
        const ref = this.vcr.createComponent(Cmp);
        ref.setInput('code', codeText);
        ref.changeDetectorRef.detectChanges();
        this.pluginHost().nativeElement.appendChild(ref.location.nativeElement);
        this.pluginRefs.push(ref);
      }
    });

    // Shiki highlight (only for non-registered languages).
    effect((onCleanup) => {
      const lang = this.language();
      const codeText = this.code();

      if (CODE_LANGUAGE_COMPONENTS.has(lang)) {
        this.highlighted.set(null);
        return;
      }

      let cancelled = false;
      // cancel the stale result if the effect re-runs or is destroyed
      onCleanup(() => {
        cancelled = true;
      });

      void this.highlighter.highlight(codeText, lang).then((html) => {
        if (cancelled) {
          return;
        }
        // Shiki output is safe (it escapes the code itself) — trust directly.
        this.highlighted.set(this.sanitizer.bypassSecurityTrustHtml(html));
      });
    });
  }

  ngOnDestroy(): void {
    this.disposePlugins();
  }

  private disposePlugins(): void {
    for (const ref of this.pluginRefs) {
      ref.destroy();
    }
    this.pluginRefs = [];
  }
}
