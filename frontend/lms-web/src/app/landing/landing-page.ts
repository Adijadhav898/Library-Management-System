import { DOCUMENT, isPlatformBrowser } from '@angular/common';
import { afterNextRender, ChangeDetectionStrategy, Component, inject, OnDestroy, PLATFORM_ID } from '@angular/core';
import { ScrollAnimation } from '../scroll-animation/scroll-animation';
import { LandingCta } from './landing-cta';
import { LandingFeatures } from './landing-features';
import { LandingFooter } from './landing-footer';
import { LandingHow } from './landing-how';
import { LandingNav } from './landing-nav';
import { LandingRoles } from './landing-roles';
import { LandingStats } from './landing-stats';

@Component({
  selector: 'app-landing-page',
  imports: [
    LandingNav,
    ScrollAnimation,
    LandingFeatures,
    LandingHow,
    LandingStats,
    LandingRoles,
    LandingCta,
    LandingFooter,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-landing-nav />
    <main>
      <app-scroll-animation id="top" />
      <app-landing-features />
      <app-landing-how />
      <app-landing-stats />
      <app-landing-roles />
      <app-landing-cta />
    </main>
    <app-landing-footer />
  `,
  styleUrl: './landing-page.scss',
})
export class LandingPage implements OnDestroy {
  private readonly document = inject(DOCUMENT);
  private readonly platformId = inject(PLATFORM_ID);
  private readonly previousBackground: string;
  private readonly previousBackgroundPriority: string;

  constructor() {
    const body = this.document.body;
    this.previousBackground = body.style.getPropertyValue('background-color');
    this.previousBackgroundPriority = body.style.getPropertyPriority('background-color');
    if (isPlatformBrowser(this.platformId)) {
      body.style.setProperty('background-color', '#0a0a0a');
      this.document.documentElement.classList.add('landing-page-active');
    }
  }

  ngOnDestroy(): void {
    if (!isPlatformBrowser(this.platformId)) return;
    this.document.documentElement.classList.remove('landing-page-active');
    const bodyStyle = this.document.body.style;
    if (this.previousBackground) {
      bodyStyle.setProperty('background-color', this.previousBackground, this.previousBackgroundPriority);
    } else {
      bodyStyle.removeProperty('background-color');
    }
  }
}
