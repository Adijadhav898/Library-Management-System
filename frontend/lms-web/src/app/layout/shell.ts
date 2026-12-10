import { Component, computed, inject } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatListModule } from '@angular/material/list';
import { MatSidenavModule } from '@angular/material/sidenav';
import { MatToolbarModule } from '@angular/material/toolbar';
import { BreakpointObserver } from '@angular/cdk/layout';
import { toSignal } from '@angular/core/rxjs-interop';
import { map } from 'rxjs';
import { AuthService } from '../core/auth.service';

@Component({
  selector: 'app-shell',
  imports: [RouterOutlet, RouterLink, RouterLinkActive, MatToolbarModule, MatSidenavModule, MatListModule, MatIconModule, MatButtonModule],
  template: `
    <mat-sidenav-container class="container">
      <mat-sidenav [mode]="isMobile() ? 'over' : 'side'" [opened]="!isMobile() || open" (closedStart)="open = false" #nav>
        <div class="brand"><mat-icon>local_library</mat-icon> Library</div>
        <mat-nav-list>
          @for (item of visibleItems(); track item.path) {
            <a mat-list-item [routerLink]="item.path" routerLinkActive="active" (click)="isMobile() && nav.close()">
              <mat-icon matListItemIcon>{{ item.icon }}</mat-icon>
              <span matListItemTitle>{{ item.label }}</span>
            </a>
          }
        </mat-nav-list>
      </mat-sidenav>
      <mat-sidenav-content>
        <mat-toolbar>
          @if (isMobile()) {
            <button mat-icon-button (click)="open = true; nav.open()" aria-label="Menu"><mat-icon>menu</mat-icon></button>
          }
          <span class="spacer"></span>
          <span class="who">{{ auth.user()?.firstName }} {{ auth.user()?.lastName }}</span>
          <button mat-button (click)="auth.logout()"><mat-icon>logout</mat-icon> Sign out</button>
        </mat-toolbar>
        <router-outlet />
      </mat-sidenav-content>
    </mat-sidenav-container>
  `,
  styles: `
    .container { height: 100vh; }
    mat-sidenav { width: 230px; }
    .brand { display: flex; align-items: center; gap: 8px; padding: 20px 16px; font: var(--mat-sys-title-large); color: var(--mat-sys-primary); }
    .spacer { flex: 1; }
    .who { margin-right: 8px; }
    mat-toolbar { position: sticky; top: 0; z-index: 2; background: var(--mat-sys-surface); border-bottom: 1px solid var(--mat-sys-outline-variant); }
    .active { background: var(--mat-sys-secondary-container); }
  `,
})
export class Shell {
  protected readonly auth = inject(AuthService);
  protected open = false;
  protected readonly isMobile = toSignal(
    inject(BreakpointObserver).observe('(max-width: 800px)').pipe(map((r) => r.matches)),
    { initialValue: false },
  );
  protected readonly items: { path: string; label: string; icon: string; adminOnly?: boolean }[] = [
    { path: '/dashboard', label: 'Dashboard', icon: 'dashboard' },
    { path: '/books', label: 'Books', icon: 'menu_book' },
    { path: '/members', label: 'Members', icon: 'people' },
    { path: '/loans', label: 'Loans', icon: 'swap_horiz' },
    { path: '/staff', label: 'Staff', icon: 'badge', adminOnly: true },
  ];
  protected readonly visibleItems = computed(() => this.items.filter((i) => !i.adminOnly || this.auth.isAdmin()));
}
