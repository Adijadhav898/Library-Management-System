import { ChangeDetectionStrategy, Component } from '@angular/core';
import { LandingRevealDirective } from './landing-reveal.directive';

@Component({
  selector: 'app-landing-how',
  imports: [LandingRevealDirective],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section id="how" class="section">
      <div class="content">
        <p class="eyebrow" appReveal>A CLEARER WAY TO WORK</p>
        <h2 appReveal>How it works</h2>
        <div class="steps">
          @for (step of steps; track step.number) {
            <article class="step" appReveal>
              <span class="number">{{ step.number }}</span>
              <h3>{{ step.title }}</h3>
              <p>{{ step.description }}</p>
            </article>
          }
        </div>
      </div>
    </section>
  `,
  styleUrl: './landing-how.scss',
})
export class LandingHow {
  readonly steps = [
    { number: '01', title: 'Add books', description: 'Create a catalog with ISBN quick add and clear book records.' },
    { number: '02', title: 'Register members', description: 'Keep member details and membership types together.' },
    { number: '03', title: 'Issue and track', description: 'Manage loans, returns, due dates and fines in one place.' },
  ];
}
