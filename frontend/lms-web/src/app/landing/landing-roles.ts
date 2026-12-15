import { ChangeDetectionStrategy, Component } from '@angular/core';
import { LandingRevealDirective } from './landing-reveal.directive';

@Component({
  selector: 'app-landing-roles',
  imports: [LandingRevealDirective],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section id="roles" class="section">
      <div class="content">
        <p class="eyebrow" appReveal>THE RIGHT ACCESS FOR EVERYONE</p>
        <h2 appReveal>One library. Clear roles.</h2>
        <div class="role-grid">
          <article class="role-card" appReveal>
            <span class="material-icons" aria-hidden="true">admin_panel_settings</span>
            <h3>Admin</h3>
            <p>Manage the library workspace and its staff accounts.</p>
            <span class="access">Full staff access</span>
          </article>
          <article class="role-card" appReveal>
            <span class="material-icons" aria-hidden="true">support_agent</span>
            <h3>Librarian</h3>
            <p>Manage books, members, circulation and the dashboard; staff management stays admin-only.</p>
            <span class="access">Staff access</span>
          </article>
          <article class="role-card" appReveal>
            <span class="material-icons" aria-hidden="true">person</span>
            <h3>Member</h3>
            <p>Use library services with staff support; member accounts are not granted staff-route access.</p>
            <span class="access">Staff tools protected</span>
          </article>
        </div>
      </div>
    </section>
  `,
  styleUrl: './landing-roles.scss',
})
export class LandingRoles {}
