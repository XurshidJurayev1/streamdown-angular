import { EnvironmentProviders, makeEnvironmentProviders } from '@angular/core';
import { STREAMDOWN_ANIMATE } from '../hast/hast-renderer.service';

/**
 * Enables the fade-in animation for elements that newly appear during streaming.
 * Thanks to diffing (reconcile), only NEW DOM is animated — existing elements don't replay.
 * `prefers-reduced-motion` is respected.
 */
export function provideStreamdownAnimation(): EnvironmentProviders {
  return makeEnvironmentProviders([{ provide: STREAMDOWN_ANIMATE, useValue: true }]);
}
