/**
 * Fade-in animation for new elements (those that appear during streaming).
 * The styles must be global (the renderer creates DOM outside the Angular template),
 * so we inject them into `document.head` once.
 */
export const FADE_CLASS = 'ngx-sd-fade';

let injected = false;

/** Injects the fade-in keyframe + class styles once. */
export function ensureFadeStyles(): void {
  if (injected || typeof document === 'undefined') {
    return;
  }
  injected = true;
  const style = document.createElement('style');
  style.textContent = `
@keyframes ngx-sd-fadein { from { opacity: 0; transform: translateY(2px); } to { opacity: 1; transform: none; } }
.${FADE_CLASS} { animation: ngx-sd-fadein 0.4s ease-out; }
@media (prefers-reduced-motion: reduce) { .${FADE_CLASS} { animation: none; } }
`;
  document.head.appendChild(style);
}
