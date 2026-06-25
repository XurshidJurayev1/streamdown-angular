import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { StreamdownComponent } from 'streamdown-angular';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [StreamdownComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="wrap">
      <div class="controls">
        <button (click)="stream()">▶ Simulate streaming</button>
        <label>
          <input type="checkbox" [checked]="caret()" (change)="toggleCaret($event)" />
          caret (typing cursor)
        </label>
      </div>

      <!-- textarea shows the full source and stays static during streaming -->
      <textarea [value]="source()" (input)="onInput($event)"></textarea>

      <hr />

      <!-- the rendered output is what streams (fed by displayed, not the textarea) -->
      <ngx-streamdown [content]="displayed()" [caret]="caret()" />
    </div>
  `,
  styles: [
    `
      .wrap { max-width: 820px; margin: 2rem auto; padding: 0 1rem; }
      .controls { display: flex; align-items: center; gap: 12px; margin-bottom: 8px; font-size: 14px; }
      button { padding: 6px 12px; cursor: pointer; }
      textarea { width: 100%; min-height: 200px; font-family: monospace; font-size: 13px; padding: 8px; box-sizing: border-box; }
    `,
  ],
})
export class App {
  readonly caret = signal(false);

  // Everything — title, description, usage and feature samples — is a single Markdown document.
  readonly source = signal(`# streamdown-angular

Stream-safe Markdown rendering for Angular — signals, OnPush, Shiki, tables, Mermaid, KaTeX.

## Usage

Install:

\`\`\`bash
npm i streamdown-angular
\`\`\`

Use the component:

\`\`\`ts
import { Component, signal } from '@angular/core';
import { StreamdownComponent } from 'streamdown-angular';

@Component({
  selector: 'app-chat',
  imports: [StreamdownComponent],
  template: '<ngx-streamdown [content]="md()" [caret]="true" />',
})
export class ChatComponent {
  md = signal('# Hello **world**');
}
\`\`\`

## Features

This is **bold**, *italic*, and a [link](https://angular.dev) with inline math $E = mc^2$.

- lists, **bold**, *italic*
- tables & code highlighting

| Framework | Year |
| --- | --- |
| Angular | 2016 |
| React | 2013 |

\`\`\`mermaid
graph LR
  MD --> HAST --> DOM
\`\`\`
`);

  // what's actually rendered/streamed — decoupled from the (static) textarea
  readonly displayed = signal(this.source());

  onInput(event: Event): void {
    const value = (event.target as HTMLTextAreaElement).value;
    this.source.set(value);
    this.displayed.set(value); // live render while editing
  }

  toggleCaret(event: Event): void {
    this.caret.set((event.target as HTMLInputElement).checked);
  }

  /**
   * Simulates streaming: the textarea stays static (full source), only the rendered
   * output (`displayed`) is fed character by character.
   */
  stream(): void {
    const full = this.source();
    let i = 0;
    this.displayed.set('');
    this.caret.set(true); // show the typing cursor while streaming
    const id = setInterval(() => {
      i += 6;
      this.displayed.set(full.slice(0, i));
      if (i >= full.length) {
        clearInterval(id);
        this.caret.set(false);
      }
    }, 20);
  }
}
