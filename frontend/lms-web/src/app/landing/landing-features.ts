import { ChangeDetectionStrategy, Component } from '@angular/core';
import { LandingRevealDirective } from './landing-reveal.directive';

@Component({
  selector: 'app-landing-features',
  imports: [LandingRevealDirective],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section id="features" class="section">
      <div class="content">
        <p class="eyebrow" appReveal>MADE FOR MODERN LIBRARIES</p>
        <h2 appReveal>Everything a modern library needs</h2>
        <div class="feature-grid">
          @for (feature of features; track feature.title) {
            <article class="feature-card" appReveal>
              <span class="material-icons" aria-hidden="true">{{ feature.icon }}</span>
              <h3>{{ feature.title }}</h3>
              <p>{{ feature.description }}</p>
            </article>
          }
        </div>
      </div>
    </section>
  `,
  styleUrl: './landing-features.scss',
})
export class LandingFeatures {
  readonly features = [
    { icon: 'menu_book', title: 'Catalog and ISBN quick add', description: 'Build a searchable collection in less time.' },
    { icon: 'sync_alt', title: 'Issue, return and fines', description: 'Keep circulation and due dates in sync.' },
    { icon: 'groups', title: 'Members and membership types', description: 'Organize your community with ease.' },
    { icon: 'bookmark_add', title: 'Reservations', description: 'Manage holds and keep popular books moving.' },
    { icon: 'query_stats', title: 'Reports and dashboard', description: 'See the activity that matters at a glance.' },
    { icon: 'mark_email_read', title: 'Email and audit log', description: 'Stay informed with a clear activity trail.' },
  ];
}
