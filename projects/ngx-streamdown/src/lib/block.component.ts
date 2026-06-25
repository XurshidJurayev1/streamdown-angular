import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { HastRendererComponent } from './hast/hast-renderer.component';
import { MarkdownService } from './markdown.service';

/**
 * Renders a single markdown block (Streamdown `Block`, memoized).
 *
 * Thanks to `OnPush` + the parent's `@for track $index`, only the changed block
 * re-renders — the streaming equivalent of React's `memo()`.
 */
@Component({
  selector: 'ngx-block',
  standalone: true,
  imports: [HastRendererComponent],
  template: `<ngx-hast-renderer [hast]="hast()" [caret]="caret()" />`,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BlockComponent {
  /** Markdown text of a single block */
  readonly content = input.required<string>();
  /** Fix incomplete markdown (remend) */
  readonly parseIncompleteMarkdown = input<boolean>(true);
  /** Whether to append a streaming caret at the end of this block (last block only) */
  readonly caret = input(false);

  private readonly md = inject(MarkdownService);

  // React's useMemo(unified.process) → computed
  readonly hast = computed(() =>
    this.md.toHast(this.content(), { remend: this.parseIncompleteMarkdown() }),
  );
}
