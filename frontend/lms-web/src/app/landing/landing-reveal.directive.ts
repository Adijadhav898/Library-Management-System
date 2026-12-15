import { isPlatformBrowser } from '@angular/common';
import { afterNextRender, Directive, ElementRef, inject, OnDestroy, PLATFORM_ID } from '@angular/core';

@Directive({
  selector: '[appReveal]',
  standalone: true,
})
export class LandingRevealDirective implements OnDestroy {
  private readonly element = inject(ElementRef<HTMLElement>).nativeElement;
  private readonly platformId = inject(PLATFORM_ID);
  private observer: IntersectionObserver | null = null;

  constructor() {
    afterNextRender(() => {
      if (!isPlatformBrowser(this.platformId) || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        return;
      }
      this.element.classList.add('reveal-ready');
      this.observer = new IntersectionObserver(
        ([entry]) => {
          if (!entry?.isIntersecting) return;
          this.element.classList.add('is-visible');
          this.observer?.unobserve(this.element);
        },
        { threshold: 0.12 },
      );
      this.observer.observe(this.element);
    });
  }

  ngOnDestroy(): void {
    this.observer?.disconnect();
  }
}
