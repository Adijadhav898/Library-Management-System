import { DOCUMENT, isPlatformBrowser } from '@angular/common';
import { ChangeDetectionStrategy, Component, HostListener, inject, OnDestroy, PLATFORM_ID, signal } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-landing-nav',
  imports: [RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <header class="nav-shell" [class.scrolled]="scrolled()" [class.menu-open]="menuOpen()">
      <nav aria-label="Main navigation">
        <div class="nav-inner">
          <a class="brand" href="#top" (click)="navigateTo($event, 'top')" aria-label="LmsWeb home">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M4 5.5c3.1-.9 6-.4 8 1.2v13c-2-1.6-4.9-2.1-8-1.2zM20 5.5c-3.1-.9-6-.4-8 1.2v13c2-1.6 4.9-2.1 8-1.2z" />
            </svg>
            <span>LmsWeb</span>
          </a>
          <div class="desktop-links">
            <a href="#features" (click)="navigateTo($event, 'features')">Features</a>
            <a href="#how" (click)="navigateTo($event, 'how')">How it works</a>
            <a href="#roles" (click)="navigateTo($event, 'roles')">Roles</a>
            <a href="#contact" (click)="navigateTo($event, 'contact')">Contact</a>
          </div>
          <div class="nav-actions">
            <a class="login-link" routerLink="/login" (click)="closeMenu()">Login</a>
            <button
              class="menu-toggle"
              type="button"
              [attr.aria-expanded]="menuOpen()"
              aria-controls="mobile-navigation"
              [attr.aria-label]="menuOpen() ? 'Close navigation menu' : 'Open navigation menu'"
              (click)="toggleMenu()"
            >
              <span></span><span></span><span></span>
            </button>
          </div>
        </div>
        <div id="mobile-navigation" class="mobile-panel" [class.open]="menuOpen()">
          <a href="#features" (click)="navigateTo($event, 'features')">Features</a>
          <a href="#how" (click)="navigateTo($event, 'how')">How it works</a>
          <a href="#roles" (click)="navigateTo($event, 'roles')">Roles</a>
          <a href="#contact" (click)="navigateTo($event, 'contact')">Contact</a>
        </div>
      </nav>
    </header>
  `,
  styleUrl: './landing-nav.scss',
})
export class LandingNav implements OnDestroy {
  readonly scrolled = signal(false);
  readonly menuOpen = signal(false);
  private readonly document = inject(DOCUMENT);
  private readonly platformId = inject(PLATFORM_ID);

  constructor() {
    if (isPlatformBrowser(this.platformId)) {
      this.updateScrollState();
      window.addEventListener('scroll', this.onScroll, { passive: true });
    }
  }

  ngOnDestroy(): void {
    if (isPlatformBrowser(this.platformId)) {
      window.removeEventListener('scroll', this.onScroll);
    }
  }

  @HostListener('document:keydown', ['$event'])
  onEscape(event: KeyboardEvent): void {
    if (event.key === 'Escape') this.closeMenu();
  }

  toggleMenu(): void {
    this.menuOpen.update((open) => !open);
  }

  closeMenu(): void {
    this.menuOpen.set(false);
  }

  navigateTo(event: MouseEvent, id: string): void {
    event.preventDefault();
    this.closeMenu();
    const target = this.document.getElementById(id);
    if (!target || !isPlatformBrowser(this.platformId)) return;
    const behavior: ScrollBehavior = window.matchMedia('(prefers-reduced-motion: reduce)').matches
      ? 'auto'
      : 'smooth';
    target.scrollIntoView({ behavior, block: 'start' });
  }

  private readonly onScroll = (): void => this.updateScrollState();

  private updateScrollState(): void {
    this.scrolled.set(window.scrollY > 80);
  }
}
