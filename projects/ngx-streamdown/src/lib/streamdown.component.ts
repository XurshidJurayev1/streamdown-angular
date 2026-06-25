import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { BlockComponent } from './block.component';
import { LinkModalComponent } from './components/link-modal.component';
import { parseMarkdownIntoBlocks } from './core/parse-blocks';
import { detectDirection } from './core/detect-direction';

/**
 * Main public component (Streamdown `index.tsx`).
 *
 * Usage:
 *   <ngx-streamdown [content]="markdown()" />
 *
 * Data flow (React useMemo chain → Angular computed):
 *   content → parseMarkdownIntoBlocks → @for(block) → ngx-block → hast-renderer
 */
@Component({
  selector: 'ngx-streamdown',
  standalone: true,
  imports: [BlockComponent, LinkModalComponent],
  template: `
    @for (block of blocks(); track $index) {
      <ngx-block
        [content]="block"
        [parseIncompleteMarkdown]="parseIncompleteMarkdown()"
        [caret]="caret() && $last"
      />
    }
    <ngx-link-modal />
  `,
  host: {
    class: 'ngx-streamdown',
    '[attr.dir]': 'dir()',
  },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class StreamdownComponent {
  /** Markdown text to render (grows during streaming) */
  readonly content = input<string>('');
  /** Fix incomplete markdown (such as `**bold` during streaming). Default: true */
  readonly parseIncompleteMarkdown = input<boolean>(true);
  /** Show a streaming caret (typing cursor) at the end of the last block. Default: false */
  readonly caret = input<boolean>(false);

  // Split into blocks — only the changed block re-renders
  readonly blocks = computed(() => parseMarkdownIntoBlocks(this.content() ?? ''));
  // Automatic RTL/LTR detection
  readonly dir = computed(() => detectDirection(this.content() ?? ''));
}
