import { CurrencyPipe } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { CirculationApi } from '../../core/api/circulation.api';
import { DashboardStatsDto, TopBorrowedBooksDto } from '../../core/models';
import { Notify } from '../../core/notify.service';

@Component({
  selector: 'app-dashboard',
  imports: [MatCardModule, MatIconModule, MatProgressBarModule, CurrencyPipe],
  template: `
    <div class="page">
      <div class="page-header"><h1>Dashboard</h1></div>
      @if (loading()) { <mat-progress-bar mode="indeterminate" /> }
      @if (stats(); as s) {
        <div class="tiles">
          @for (t of tiles(s); track t.label) {
            <mat-card class="tile" [class.alert]="t.alert">
              <mat-icon>{{ t.icon }}</mat-icon>
              <div class="value">{{ t.value }}</div>
              <div class="muted">{{ t.label }}</div>
            </mat-card>
          }
        </div>
        <mat-card class="panel">
          <mat-card-header><mat-card-title>This month</mat-card-title></mat-card-header>
          <mat-card-content class="month">
            <span>Loans issued: <b>{{ s.loansThisMonth }}</b></span>
            <span>Returns: <b>{{ s.returnsThisMonth }}</b></span>
            <span>Books added: <b>{{ s.booksAddedThisMonth }}</b></span>
            <span>New members: <b>{{ s.newMembersThisMonth }}</b></span>
            <span>Outstanding fines: <b>{{ s.totalOutstandingFines | currency }}</b></span>
          </mat-card-content>
        </mat-card>
      }
      <mat-card class="panel">
        <mat-card-header><mat-card-title>Most borrowed books</mat-card-title></mat-card-header>
        <mat-card-content>
          @for (b of top(); track b.bookId; let i = $index) {
            <div class="row"><span>{{ i + 1 }}. {{ b.title }}</span><span class="chip">{{ b.borrowCount }} loans</span></div>
          } @empty {
            <div class="empty">No loans yet.</div>
          }
        </mat-card-content>
      </mat-card>
    </div>
  `,
  styles: `
    .tiles { display: grid; grid-template-columns: repeat(auto-fill, minmax(180px, 1fr)); gap: 16px; margin-bottom: 16px; }
    .tile { padding: 16px; display: flex; flex-direction: column; gap: 4px; }
    .tile mat-icon { color: var(--mat-sys-primary); }
    .tile.alert mat-icon, .tile.alert .value { color: var(--mat-sys-error); }
    .value { font: var(--mat-sys-headline-medium); }
    .panel { margin-bottom: 16px; padding: 8px 8px 16px; }
    .month { display: flex; flex-wrap: wrap; gap: 8px 24px; padding-top: 12px; }
    .row { display: flex; justify-content: space-between; align-items: center; padding: 10px 0; border-bottom: 1px solid var(--mat-sys-outline-variant); }
  `,
})
export class Dashboard {
  private readonly api = inject(CirculationApi);
  private readonly notify = inject(Notify);

  protected readonly stats = signal<DashboardStatsDto | null>(null);
  protected readonly top = signal<TopBorrowedBooksDto[]>([]);
  protected readonly loading = signal(true);

  constructor() {
    this.api.dashboard().subscribe({
      next: (s) => { this.stats.set(s); this.loading.set(false); },
      error: (e) => { this.notify.error(e); this.loading.set(false); },
    });
    this.api.topBooks(5).subscribe({ next: (t) => this.top.set(t), error: (e) => this.notify.error(e) });
  }

  protected tiles(s: DashboardStatsDto) {
    return [
      { label: 'Books', value: s.totalBooks, icon: 'menu_book', alert: false },
      { label: 'Members', value: s.totalMembers, icon: 'people', alert: false },
      { label: 'Active loans', value: s.activeLoans, icon: 'swap_horiz', alert: false },
      { label: 'Overdue loans', value: s.overdueLoans, icon: 'warning', alert: s.overdueLoans > 0 },
      { label: 'Pending reservations', value: s.pendingReservations, icon: 'bookmark', alert: false },
    ];
  }
}
