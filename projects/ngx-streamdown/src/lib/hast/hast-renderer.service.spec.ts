import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import type { Root } from 'hast';
import { HastRendererComponent } from './hast-renderer.component';
import { MarkdownService } from '../markdown.service';

@Component({
  standalone: true,
  imports: [HastRendererComponent],
  template: `<ngx-hast-renderer [hast]="h()" />`,
})
class Host {
  h = signal<Root>({ type: 'root', children: [] });
}

describe('HastRendererComponent', () => {
  let md: MarkdownService;

  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [Host] });
    md = TestBed.inject(MarkdownService);
  });

  it('renders an h1 with the heading text', () => {
    const fixture = TestBed.createComponent(Host);
    fixture.componentInstance.h.set(md.toHast('# Hello'));
    fixture.detectChanges();

    const h1 = fixture.nativeElement.querySelector('h1') as HTMLElement;
    expect(h1).toBeTruthy();
    expect(h1.textContent).toBe('Hello');
  });

  it('reuses the same h1 element instance across input changes (reconciliation)', () => {
    const fixture = TestBed.createComponent(Host);
    fixture.componentInstance.h.set(md.toHast('# Hello'));
    fixture.detectChanges();

    const before = fixture.nativeElement.querySelector('h1') as HTMLElement;
    expect(before.textContent).toBe('Hello');

    fixture.componentInstance.h.set(md.toHast('# Hello world'));
    fixture.detectChanges();

    const after = fixture.nativeElement.querySelector('h1') as HTMLElement;
    expect(after.textContent).toBe('Hello world');
    // diffing must keep the SAME DOM element instance
    expect(after).toBe(before);
  });
});
