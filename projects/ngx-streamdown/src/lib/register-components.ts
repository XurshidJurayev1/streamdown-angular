import { COMPONENT_MAP } from './hast/component-map';
import { CodeBlockComponent } from './code-block/code-block.component';
import { TableComponent } from './table/table.component';
import { ImageComponent } from './components/image.component';

let registered = false;

/**
 * Registers the default custom components into COMPONENT_MAP (once).
 *
 * Called in the `HastRendererComponent` constructor (at runtime) — so the `pre` and
 * `table` tags are bound to their components before any render begins.
 * The runtime call is safe from bundler tree-shaking (not a side-effect import).
 *
 * After this call, users can add their own tags to COMPONENT_MAP or replace the
 * defaults.
 */
export function registerDefaultComponents(): void {
  if (registered) {
    return;
  }
  registered = true;
  if (!COMPONENT_MAP.has('pre')) {
    COMPONENT_MAP.set('pre', CodeBlockComponent); // code blocks (Shiki, copy/download)
  }
  if (!COMPONENT_MAP.has('table')) {
    COMPONENT_MAP.set('table', TableComponent); // tables (copy/download MD/CSV)
  }
  if (!COMPONENT_MAP.has('img')) {
    COMPONENT_MAP.set('img', ImageComponent); // images (loading/error states)
  }
}
