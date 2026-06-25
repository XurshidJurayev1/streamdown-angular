import {
  ChangeDetectionStrategy,
  Component,
  ComponentRef,
  ElementRef,
  OnDestroy,
  OnInit,
  ViewContainerRef,
  inject,
  input,
} from '@angular/core';
import type { Element } from 'hast';
import { HastRendererService } from './hast-renderer.service';

/**
 * A standalone component that renders a single generic HAST element node.
 *
 * The main render path goes through `HastRendererService` directly with Renderer2
 * (wrapper-free, for correct HTML semantics). This component serves as a reusable
 * unit: for when special components want to render their HAST children, or to use it
 * from a template as `<ngx-hast-element [node]="...">`.
 *
 * `:host { display: contents }` — the `<ngx-hast-element>` wrapper does not affect layout.
 */
@Component({
  selector: 'ngx-hast-element',
  standalone: true,
  template: '',
  styles: [':host { display: contents; }'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HastElementComponent implements OnInit, OnDestroy {
  /** The HAST element node to render */
  readonly node = input.required<Element>();

  private readonly hostRef = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly vcr = inject(ViewContainerRef);
  private readonly renderer = inject(HastRendererService);
  private refs: ComponentRef<unknown>[] = [];

  ngOnInit(): void {
    // render the node itself (and its children) into the host element
    this.refs = this.renderer.renderNodes([this.node()], this.hostRef.nativeElement, this.vcr);
  }

  ngOnDestroy(): void {
    this.renderer.clear(this.hostRef.nativeElement, this.refs);
  }
}
