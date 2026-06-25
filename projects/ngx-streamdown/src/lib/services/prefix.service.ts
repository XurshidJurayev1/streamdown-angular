import { EnvironmentProviders, Injectable, InjectionToken, inject, makeEnvironmentProviders } from '@angular/core';

/**
 * CSS class/data-attribute prefix. Equivalent of Streamdown `prefix-context.tsx`.
 * Provides a stable "hook" for styling (e.g. `data-streamdown="code-block"`).
 */
export const STREAMDOWN_PREFIX = new InjectionToken<string>('STREAMDOWN_PREFIX');

@Injectable({ providedIn: 'root' })
export class PrefixService {
  /** Default prefix 'streamdown'. */
  readonly prefix = inject(STREAMDOWN_PREFIX, { optional: true }) ?? 'streamdown';

  /** `prefixed('code-block')` → `'streamdown-code-block'`. */
  prefixed(name: string): string {
    return `${this.prefix}-${name}`;
  }
}

/** Overrides the class/data-attribute prefix. */
export function provideStreamdownPrefix(prefix: string): EnvironmentProviders {
  return makeEnvironmentProviders([{ provide: STREAMDOWN_PREFIX, useValue: prefix }]);
}
