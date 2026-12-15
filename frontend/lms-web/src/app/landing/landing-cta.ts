import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { LandingRevealDirective } from './landing-reveal.directive';

@Component({
  selector: 'app-landing-cta',
  imports: [RouterLink, LandingRevealDirective],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="cta">
      <div class="inner" appReveal>
        <div>
          <p class="eyebrow">YOUR LIBRARY, IN GOOD ORDER</p>
          <h2>Ready to run your library?</h2>
        </div>
        <a routerLink="/login">Login to dashboard <span aria-hidden="true">→</span></a>
      </div>
    </section>
  `,
  styleUrl: './landing-cta.scss',
})
export class LandingCta {}
