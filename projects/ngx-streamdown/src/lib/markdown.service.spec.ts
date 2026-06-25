import { TestBed } from '@angular/core/testing';
import type { Element, Root, RootContent, ElementContent } from 'hast';
import { MarkdownService } from './markdown.service';

/** Recursively collect every element tagName in the tree. */
function collectTagNames(node: Root | RootContent | ElementContent, out: string[] = []): string[] {
  if (node.type === 'element') {
    out.push((node as Element).tagName);
  }
  const children = (node as { children?: ElementContent[] }).children;
  if (children) {
    for (const child of children) {
      collectTagNames(child, out);
    }
  }
  return out;
}

describe('MarkdownService.toHast', () => {
  let svc: MarkdownService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    svc = TestBed.inject(MarkdownService);
  });

  it('returns a root node', () => {
    const root = svc.toHast('hello');
    expect(root.type).toBe('root');
  });

  it('renders headings and emphasis (h1 + strong)', () => {
    const root = svc.toHast('# Hi\n\n**b**');
    const tags = collectTagNames(root);
    expect(tags).toContain('h1');
    expect(tags).toContain('strong');
  });

  it('sanitizes away script tags', () => {
    const root = svc.toHast('<script>alert(1)</script>');
    const tags = collectTagNames(root);
    expect(tags).not.toContain('script');
  });

  it('closes incomplete bold via remend by default', () => {
    const root = svc.toHast('**bold');
    expect(collectTagNames(root)).toContain('strong');
  });

  it('does not close incomplete bold when remend is disabled', () => {
    const root = svc.toHast('**bold', { remend: false });
    expect(collectTagNames(root)).not.toContain('strong');
  });
});
