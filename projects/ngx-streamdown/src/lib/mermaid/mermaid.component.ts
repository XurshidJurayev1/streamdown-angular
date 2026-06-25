import {
  ChangeDetectionStrategy,
  Component,
  effect,
  ElementRef,
  inject,
  input,
  Renderer2,
  signal,
  viewChild,
} from '@angular/core';
import { TranslationsService } from '../services/translations.service';

/**
 * Module-level counter that provides a stable, unique id for each diagram.
 *
 * Instead of `Math.random`/`Date` we use a simple incrementing counter — this is
 * deterministic in SSR/test environments and guarantees the unique id mermaid requires.
 */
let diagramCounter = 0;

/**
 * Module-level flag for initializing the mermaid library only once.
 *
 * Since `mermaid` is an optional peer dependency, it is loaded via dynamic `import()`;
 * therefore we also keep the init state at module level (shared across instances).
 */
let mermaidInitialized = false;

/**
 * Component that converts a `mermaid` language block into an SVG diagram.
 *
 * It is registered in the code-language registry via `provideStreamdownMermaid()`;
 * after that, ```mermaid code blocks are rendered with this component instead of Shiki highlighting.
 *
 * Data flow:
 *   code() changes → effect → renderDiagram() → dynamic import('mermaid') → m.render() → innerHTML
 */
@Component({
  selector: 'ngx-mermaid',
  standalone: true,
  template: `
    @if (errorMessage(); as err) {
      <div class="sd-mermaid-error">
        <p><strong>{{ t.mermaidError }}</strong></p>
        <p>{{ err }}</p>
        <pre>{{ code() }}</pre>
      </div>
    } @else if (rendering() && !hasRendered()) {
      <p class="sd-mermaid-loading">{{ t.renderingDiagram }}</p>
    }
    <!-- The diagram SVG is placed in this container (shown when there is no error) -->
    <div #host class="ngx-mermaid" [hidden]="!!errorMessage()"></div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MermaidComponent {
  /** Raw mermaid source to render (provided by the registry via the `code` input) */
  readonly code = input.required<string>();

  /** Container where the SVG is placed */
  private readonly host = viewChild.required<ElementRef<HTMLDivElement>>('host');

  private readonly renderer = inject(Renderer2);
  protected readonly t = inject(TranslationsService).t;

  /** Indicates a render is in progress (loading state) */
  protected readonly rendering = signal(false);
  /** Error message (when non-empty, the error box is shown) */
  protected readonly errorMessage = signal<string | null>(null);
  /** Whether at least one successful render has occurred (for streaming UX) */
  protected readonly hasRendered = signal(false);

  /**
   * Sequence number of the most recent render request. Async renders may finish out of order —
   * we only write the result of the latest request to the DOM (to avoid a race condition).
   */
  private renderSeq = 0;

  constructor() {
    // re-render the diagram whenever code() or host() changes.
    // the effect is created in an injection context (the constructor).
    effect(() => {
      // read the dependencies so the effect re-runs when a signal changes
      this.code();
      this.host();
      // delegate the async work to a separate helper (the effect callback itself must not be async)
      void this.renderDiagram();
    });
  }

  /**
   * Dynamically loads mermaid and renders the current `code()` to SVG.
   *
   * IMPORTANT: first we validate the syntax with `mermaid.parse(..., { suppressErrors: true })`.
   * During streaming, when the code is not yet complete, parse returns `false` — in that case
   * we do NOT call `m.render()` AT ALL (so mermaid's "Syntax error" bomb graphic does not
   * appear) and we keep the previous diagram.
   */
  private async renderDiagram(): Promise<void> {
    const source = this.code().trim();
    const container = this.host().nativeElement;
    const seq = ++this.renderSeq;

    // empty source — do nothing
    if (!source) {
      this.rendering.set(false);
      return;
    }

    this.rendering.set(true);

    try {
      // mermaid is an optional peer dependency — dynamic import keeps it out of the base bundle
      const m = (await import('mermaid')).default;
      if (seq !== this.renderSeq) {
        return; // this request is stale — a newer one is in flight
      }

      // initialize only once; securityLevel 'strict' — output is trusted
      if (!mermaidInitialized) {
        m.initialize({ startOnLoad: false, securityLevel: 'strict', theme: 'default' });
        mermaidInitialized = true;
      }

      // validate the syntax without throwing; if false — the code is not yet complete/invalid
      const valid = await m.parse(source, { suppressErrors: true });
      if (seq !== this.renderSeq) {
        return;
      }
      if (!valid) {
        // streaming is ongoing or the code is invalid — don't show the bomb, keep the previous state
        this.errorMessage.set(null);
        this.rendering.set(false);
        return;
      }

      const id = `ngx-mermaid-${diagramCounter++}`;
      const { svg } = await m.render(id, source);
      if (seq !== this.renderSeq) {
        return; // the result is stale — don't write it
      }

      // with securityLevel 'strict', mermaid's output is considered trusted
      this.renderer.setProperty(container, 'innerHTML', svg);
      this.errorMessage.set(null);
      this.hasRendered.set(true);
    } catch (error) {
      if (seq !== this.renderSeq) {
        return;
      }
      // parse succeeded but render failed unexpectedly — show the error box
      this.errorMessage.set(error instanceof Error ? error.message : String(error));
    } finally {
      if (seq === this.renderSeq) {
        this.rendering.set(false);
      }
      // on a render error mermaid may leave an orphan `#d<id>` element in the DOM — clean it up
      removeOrphanMermaidNodes();
    }
  }
}

/**
 * Cleans up temporary elements (`#dngx-mermaid-*` and `#ngx-mermaid-*`) left orphaned
 * on `document.body` when mermaid `render()` fails — so the "bomb" graphic does not
 * linger on the page.
 */
function removeOrphanMermaidNodes(): void {
  if (typeof document === 'undefined') {
    return;
  }
  const orphans = document.querySelectorAll(
    'body > [id^="dngx-mermaid-"], body > [id^="ngx-mermaid-"]',
  );
  orphans.forEach((node) => node.remove());
}
