import {
  ComponentRef,
  Injectable,
  InjectionToken,
  Renderer2,
  RendererFactory2,
  ViewContainerRef,
  inject,
} from '@angular/core';
import type { Element, Properties, Text } from 'hast';
import { COMPONENT_MAP, ELEMENT_CLASSES, cn } from './component-map';
import type { HastChild } from '../types';
import { LinkModalService, STREAMDOWN_LINK_SAFETY } from '../components/link-modal.service';
import { FADE_CLASS, ensureFadeStyles } from '../animate/fade';

/** Add a fade-in animation to new elements (optional). */
export const STREAMDOWN_ANIMATE = new InjectionToken<boolean>('STREAMDOWN_ANIMATE');

/**
 * Internal bookkeeping record for a single rendered HAST node.
 * Diffing (reconciliation) keeps this tree of records and only updates what changed.
 */
export interface RenderedNode {
  /** Corresponding HAST node (previous state) */
  hast: HastChild;
  /** Created DOM node (text / element / component host) */
  dom: Node;
  /** For a special tag — the component ref (for cleanup and input updates) */
  componentRef?: ComponentRef<unknown>;
  /** For a generic element — its children's records */
  children?: RenderedNode[];
}

/**
 * The core of the HAST renderer. Turns a HAST tree into DOM and — most importantly —
 * on subsequent renders **diffs (reconciles)** against the existing DOM instead of
 * rebuilding the whole tree: only changed text/attributes/elements are updated. During streaming this:
 *   - eliminates "flicker" (unchanged DOM is preserved),
 *   - does not break scroll/selection/focus,
 *   - updates the `node` input of special components (code-block, table) without recreating them,
 *   - applies a fade-in animation naturally to new elements (only for new DOM).
 */
@Injectable({ providedIn: 'root' })
export class HastRendererService {
  // Renderer2 cannot be injected directly in a providedIn:'root' service — use RendererFactory2 instead
  private readonly renderer: Renderer2 = inject(RendererFactory2).createRenderer(null, null);
  // link safety (optional): when enabled, external links are opened through a modal
  private readonly linkModal = inject(LinkModalService);
  private readonly linkSafety = inject(STREAMDOWN_LINK_SAFETY, { optional: true }) ?? false;
  // fade-in animation for new elements (optional)
  private readonly animate = inject(STREAMDOWN_ANIMATE, { optional: true }) ?? false;

  /**
   * Renders the `next` HAST nodes into `parent`, diffing against the `previous` records.
   * On the first render `previous` is an empty array. Returns: the new tree of records
   * (passed to the next reconcile).
   */
  reconcile(
    parent: HTMLElement,
    previous: RenderedNode[],
    next: readonly HastChild[],
    vcr: ViewContainerRef,
  ): RenderedNode[] {
    const result: RenderedNode[] = [];
    const length = Math.max(previous.length, next.length);

    for (let i = 0; i < length; i++) {
      const old = previous[i] as RenderedNode | undefined;
      const node = next[i] as HastChild | undefined;

      // no node — remove the old record
      if (node === undefined) {
        if (old) {
          this.destroyRendered(old, parent);
        }
        continue;
      }
      // no old — create the new one and append it at the end
      if (old === undefined) {
        const created = this.createRendered(node, vcr);
        this.renderer.appendChild(parent, created.dom);
        result.push(created);
        continue;
      }
      // same type — update in place (patch)
      if (sameType(old.hast, node)) {
        result.push(this.patch(old, node, vcr));
      } else {
        // different type — replace (put the new one in place of the old)
        const created = this.createRendered(node, vcr);
        this.renderer.insertBefore(parent, created.dom, old.dom);
        this.destroyRendered(old, parent);
        result.push(created);
      }
    }
    return result;
  }

  /** Fully cleans up records rendered via reconcile (destroys component refs). */
  destroyAll(rendered: RenderedNode[]): void {
    for (const rec of rendered) {
      rec.componentRef?.destroy();
      if (rec.children) {
        this.destroyAll(rec.children);
      }
    }
  }

  // ── simple (create-only) API — used by table/element components ──────────

  /**
   * Creates the `nodes` list into `parent` (without diffing). Returns: the ComponentRefs.
   * Kept for special cases (recursive render inside a table).
   */
  renderNodes(
    nodes: readonly HastChild[],
    parent: HTMLElement,
    vcr: ViewContainerRef,
  ): ComponentRef<unknown>[] {
    const refs: ComponentRef<unknown>[] = [];
    for (const node of nodes) {
      const created = this.createRendered(node, vcr);
      this.renderer.appendChild(parent, created.dom);
      collectRefs(created, refs);
    }
    return refs;
  }

  /** Removes the DOM children under `parent` and destroys the ComponentRefs. */
  clear(parent: HTMLElement, refs: ComponentRef<unknown>[]): void {
    for (const ref of refs) {
      ref.destroy();
    }
    while (parent.firstChild) {
      this.renderer.removeChild(parent, parent.firstChild);
    }
  }

  // ── internal: create / patch / destroy ─────────────────────────────────────────

  /** Creates a new DOM/component for a single HAST node (returns detached dom). */
  private createRendered(node: HastChild, vcr: ViewContainerRef): RenderedNode {
    if (node.type === 'text') {
      // text node — XSS-safe: only createText (NEVER innerHTML)
      return { hast: node, dom: this.renderer.createText((node as Text).value) };
    }

    if (node.type === 'element') {
      const el = node as Element;
      const Cmp = COMPONENT_MAP.get(el.tagName);

      // special tag — create the Angular component
      if (Cmp) {
        const ref = vcr.createComponent(Cmp);
        ref.setInput('node', el);
        ref.changeDetectorRef.detectChanges();
        // fade-in applies to UI components only (code block, table, image) — not flowing text
        if (this.animate) {
          ensureFadeStyles();
          this.renderer.addClass(ref.location.nativeElement, FADE_CLASS);
        }
        return { hast: node, dom: ref.location.nativeElement, componentRef: ref };
      }

      // generic tag — a real DOM element (text/markup does NOT animate)
      const domEl: HTMLElement = this.renderer.createElement(el.tagName);
      this.applyProperties(domEl, el.properties);
      this.applyClasses(domEl, el);
      if (el.tagName === 'a') {
        this.enhanceAnchor(domEl, el);
      }
      const children: RenderedNode[] = [];
      for (const child of el.children) {
        const childRec = this.createRendered(child, vcr);
        this.renderer.appendChild(domEl, childRec.dom);
        children.push(childRec);
      }
      return { hast: node, dom: domEl, children };
    }

    // 'comment' | 'doctype' | 'raw' — hold the slot with an empty text node
    return { hast: node, dom: this.renderer.createText('') };
  }

  /** Updates existing DOM in place with the new HAST node (without recreating). */
  private patch(old: RenderedNode, node: HastChild, vcr: ViewContainerRef): RenderedNode {
    if (node.type === 'text') {
      const oldValue = (old.hast as Text).value;
      const newValue = (node as Text).value;
      if (oldValue !== newValue) {
        old.dom.nodeValue = newValue;
      }
      return { hast: node, dom: old.dom };
    }

    const el = node as Element;
    const domEl = old.dom as HTMLElement;

    // special component — do not recreate, only update its `node` input (memoization)
    if (old.componentRef) {
      old.componentRef.setInput('node', el);
      old.componentRef.changeDetectorRef.detectChanges();
      return { hast: node, dom: domEl, componentRef: old.componentRef };
    }

    // generic element — apply the attribute/class diff and recursively reconcile children
    this.updateAttributes(domEl, (old.hast as Element).properties, el.properties);
    this.applyClasses(domEl, el);
    const children = this.reconcile(domEl, old.children ?? [], el.children, vcr);
    return { hast: node, dom: domEl, children };
  }

  /** Cleans up the record (and its children): destroy the component + remove from DOM. */
  private destroyRendered(rec: RenderedNode, parent: HTMLElement): void {
    rec.componentRef?.destroy();
    if (rec.children) {
      // child DOM is removed together with rec.dom; only destroy the component refs
      this.destroyAll(rec.children);
    }
    if (rec.dom.parentNode === parent) {
      this.renderer.removeChild(parent, rec.dom);
    }
  }

  // ── attribute / class / anchor ─────────────────────────────────────────────────

  /**
   * For `a` tags: external links get `target=_blank` + `rel=noopener noreferrer`;
   * when link safety is enabled, intercept the click and open through a modal.
   */
  private enhanceAnchor(domEl: HTMLElement, el: Element): void {
    const href = el.properties?.['href'];
    if (typeof href !== 'string') {
      return;
    }
    if (/^https?:\/\//i.test(href)) {
      this.renderer.setAttribute(domEl, 'target', '_blank');
      this.renderer.setAttribute(domEl, 'rel', 'noopener noreferrer');
      if (this.linkSafety) {
        this.renderer.listen(domEl, 'click', (event: Event) => {
          event.preventDefault();
          this.linkModal.request(href);
        });
      }
    }
  }

  /** Merges the ELEMENT_CLASSES base with the element's own className. */
  private applyClasses(domEl: HTMLElement, el: Element): void {
    const base = ELEMENT_CLASSES[el.tagName] ?? '';
    const own = el.properties?.['className'];
    const ownStr = Array.isArray(own) ? own.join(' ') : typeof own === 'string' ? own : '';
    const merged = cn(base, ownStr);
    if (merged) {
      this.renderer.setAttribute(domEl, 'class', merged);
    } else {
      this.renderer.removeAttribute(domEl, 'class');
    }
  }

  /** HAST properties → DOM attributes (initial, full application). */
  private applyProperties(domEl: HTMLElement, props: Properties | undefined): void {
    if (!props) {
      return;
    }
    for (const [key, value] of Object.entries(props)) {
      this.setProp(domEl, key, value);
    }
  }

  /** Applies the attribute diff: removes the deleted ones, sets the new ones. */
  private updateAttributes(
    domEl: HTMLElement,
    oldProps: Properties | undefined,
    newProps: Properties | undefined,
  ): void {
    const oldP = oldProps ?? {};
    const newP = newProps ?? {};
    // removed attributes
    for (const key of Object.keys(oldP)) {
      if (!(key in newP) && key !== 'className' && !key.toLowerCase().startsWith('on')) {
        this.renderer.removeAttribute(domEl, attrName(key));
      }
    }
    // new/changed attributes
    for (const [key, value] of Object.entries(newP)) {
      this.setProp(domEl, key, value);
    }
  }

  /** Writes a single HAST property to a DOM attribute (with safe allowlist logic). */
  private setProp(domEl: HTMLElement, key: string, value: Properties[string]): void {
    // className is handled separately in applyClasses; event handlers (on*) — XSS risk, skip them
    if (key === 'className' || key.toLowerCase().startsWith('on')) {
      return;
    }
    const attr = attrName(key);
    if (value === null || value === undefined || value === false) {
      this.renderer.removeAttribute(domEl, attr);
      return;
    }
    if (value === true) {
      this.renderer.setAttribute(domEl, attr, '');
      return;
    }
    this.renderer.setAttribute(domEl, attr, Array.isArray(value) ? value.join(' ') : String(value));
  }
}

/** Converts a HAST property name to a DOM attribute name. */
function attrName(key: string): string {
  return key === 'htmlFor' ? 'for' : key.toLowerCase();
}

/** Are two HAST nodes the same type (text↔text or same tagName)? */
function sameType(a: HastChild, b: HastChild): boolean {
  if (a.type === 'text' && b.type === 'text') {
    return true;
  }
  if (a.type === 'element' && b.type === 'element') {
    return (a as Element).tagName === (b as Element).tagName;
  }
  return false;
}

/** Collects all ComponentRefs in the record tree. */
function collectRefs(rec: RenderedNode, out: ComponentRef<unknown>[]): void {
  if (rec.componentRef) {
    out.push(rec.componentRef);
  }
  if (rec.children) {
    for (const child of rec.children) {
      collectRefs(child, out);
    }
  }
}
