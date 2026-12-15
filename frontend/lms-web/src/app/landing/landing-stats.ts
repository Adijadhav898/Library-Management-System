import { isPlatformBrowser } from '@angular/common';
import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  inject,
  OnDestroy,
  PLATFORM_ID,
  signal,
} from '@angular/core';
import { LandingRevealDirective } from './landing-reveal.directive';

@Component({
  selector: 'app-landing-stats',
  imports: [LandingRevealDirective],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="stats">
      <div class="content">
        @for (metric of metrics; track metric.label; let index = $index) {
          <article class="metric" appReveal [attr.data-counter]="index">
            <p class="value">{{ metric.value() }}{{ metric.suffix }}</p>
            <p class="label">{{ metric.label }}</p>
          </article>
        }
      </div>
    </section>
  `,
  styleUrl: './landing-stats.scss',
})
export class LandingStats implements OnDestroy {
  // TODO: Replace these demo figures with live library metrics.
  readonly metrics = [
    { label: 'Books in the catalog', target: 1200, suffix: '+', value: signal(0) },
    { label: 'Members supported', target: 850, suffix: '+', value: signal(0) },
    { label: 'Loans per day', target: 42, suffix: '', value: signal(0) },
    { label: 'Reliable uptime', target: 99.9, suffix: '%', value: signal(0) },
  ];
  private readonly host = inject(ElementRef<HTMLElement>);
  private readonly platformId = inject(PLATFORM_ID);
  private observer: IntersectionObserver | null = null;
  private readonly frames = new Set<number>();

  constructor() {
    afterNextRender(() => {
      if (!isPlatformBrowser(this.platformId)) return;
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        this.metrics.forEach((metric) => metric.value.set(metric.target));
        return;
      }
      this.observer = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            if (!entry.isIntersecting) continue;
            const index = Number((entry.target as HTMLElement).dataset['counter']);
            const metric = this.metrics[index];
            if (!metric) continue;
            this.observer?.unobserve(entry.target);
            this.countUp(index, metric.target);
          }
        },
        { threshold: 0.35 },
      );
      this.host.nativeElement.querySelectorAll('[data-counter]').forEach((item: Element) => {
        this.observer?.observe(item);
      });
    });
  }

  ngOnDestroy(): void {
    this.observer?.disconnect();
    for (const frame of this.frames) window.cancelAnimationFrame(frame);
    this.frames.clear();
  }

  private countUp(index: number, target: number): void {
    const metric = this.metrics[index];
    if (!metric) return;
    const start = window.performance.now();
    const duration = 1200;
    const step = (now: number): void => {
      const progress = Math.min(1, (now - start) / duration);
      const eased = 1 - (1 - progress) ** 3;
      metric.value.set(progress === 1 ? target : Math.round(target * eased * 10) / 10);
      if (progress === 1) {
        this.frames.delete(frame);
      } else {
        this.frames.delete(frame);
        frame = window.requestAnimationFrame(step);
        this.frames.add(frame);
      }
    };
    let frame = window.requestAnimationFrame(step);
    this.frames.add(frame);
  }
}
