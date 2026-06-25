/**
 * Streaming "caret" (typing cursor) animation. In the spirit of Streamdown `lib/animate.ts`.
 *
 * The caret is placed inside DOM dynamically created by the renderer (not an Angular
 * template), so the styles must be global — we inject them into `document.head` once
 * (to avoid requiring CSS from the consumer).
 */
export const CARET_CLASS = 'ngx-sd-caret';

let injected = false;

/** Injects the global keyframe + class styles for the caret once. */
export function ensureCaretStyles(): void {
  if (injected || typeof document === 'undefined') {
    return;
  }
  injected = true;
  const style = document.createElement('style');
  style.textContent = `
@keyframes ngx-sd-blink { 0%, 100% { opacity: 1; } 50% { opacity: 0; } }
.${CARET_CLASS} {
  display: inline-block;
  width: 0.5em;
  height: 1em;
  margin-left: 1px;
  vertical-align: text-bottom;
  background: currentColor;
  border-radius: 1px;
  animation: ngx-sd-blink 1s step-start infinite;
}
`;
  document.head.appendChild(style);
}

/** Creates the caret `<span>` element. */
export function createCaret(): HTMLElement {
  ensureCaretStyles();
  const span = document.createElement('span');
  span.className = CARET_CLASS;
  span.setAttribute('aria-hidden', 'true');
  return span;
}
