import { ChangeDetectionStrategy, Component } from '@angular/core';
import { LandingRevealDirective } from './landing-reveal.directive';

@Component({
  selector: 'app-landing-footer',
  imports: [LandingRevealDirective],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <footer id="contact" class="footer">
      <div class="content">
        <div class="footer-main">
          <div class="brand-block" appReveal>
            <a class="brand" href="#top" aria-label="LmsWeb home">
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M4 5.5c3.1-.9 6-.4 8 1.2v13c-2-1.6-4.9-2.1-8-1.2zM20 5.5c-3.1-.9-6-.4-8 1.2v13c2-1.6 4.9-2.1 8-1.2z" />
              </svg>
              <span>LmsWeb</span>
            </a>
            <p>A calmer way to run your library.</p>
          </div>
          <div class="link-column" appReveal>
            <h3>Explore</h3>
            <a href="#features">Features</a>
            <a href="#how">How it works</a>
          </div>
          <div class="link-column" appReveal>
            <h3>Library</h3>
            <a href="#roles">Roles</a>
            <a href="/login">Login</a>
          </div>
          <div class="link-column" appReveal>
            <h3>Contact</h3>
            <a href="mailto:hello@lmsweb.example">Email us</a>
            <a href="#top">Back to top</a>
          </div>
        </div>
        <div class="copyright">
          <span>© {{ year }} LmsWeb. All rights reserved.</span>
          <span>Thoughtfully built for libraries.</span>
        </div>
      </div>
    </footer>
  `,
  styleUrl: './landing-footer.scss',
})
export class LandingFooter {
  readonly year = new Date().getFullYear();
}
