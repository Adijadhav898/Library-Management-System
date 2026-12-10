import { DatePipe } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatButtonToggleModule } from '@angular/material/button-toggle';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatTableModule } from '@angular/material/table';
import { MatTooltipModule } from '@angular/material/tooltip';
import { CirculationApi } from '../../core/api/circulation.api';
import { LOAN_STATUS_LABEL, LoanDto, LoanStatus } from '../../core/models';
import { Notify } from '../../core/notify.service';
import { IssueDialog } from './issue-dialog';
import { ReturnDialog } from './return-dialog';

type Filter = 'active' | 'overdue' | 'returned' | 'all';

@Component({
  selector: 'app-loans',
  imports: [DatePipe, MatTableModule, MatPaginatorModule, MatButtonModule, MatButtonToggleModule, MatIconModule, MatProgressBarModule, MatTooltipModule],
  template: `
    <div class="page">
      <div class="page-header">
        <h1>Loans</h1>
        <button mat-flat-button (click)="issue()"><mat-icon>add</mat-icon> Issue book</button>
      </div>
      <div class="toolbar-row" style="margin-bottom:12px">
        <mat-button-toggle-group [value]="filter()" (change)="setFilter($event.value)" aria-label="Filter">
          <mat-button-toggle value="active">Active</mat-button-toggle>
          <mat-button-toggle value="overdue">Overdue</mat-button-toggle>
          <mat-button-toggle value="returned">Returned</mat-button-toggle>
          <mat-button-toggle value="all">All</mat-button-toggle>
        </mat-button-toggle-group>
      </div>
      @if (loading()) { <mat-progress-bar mode="indeterminate" /> }
      <div class="table-wrap">
        <table mat-table [dataSource]="loans()">
          <ng-container matColumnDef="book"><th mat-header-cell *matHeaderCellDef>Book</th>
            <td mat-cell *matCellDef="let l"><b>{{ l.bookTitle }}</b><div class="muted">{{ l.barcode }}</div></td></ng-container>
          <ng-container matColumnDef="member"><th mat-header-cell *matHeaderCellDef>Member</th>
            <td mat-cell *matCellDef="let l">{{ l.memberName }}<div class="muted">{{ l.membershipNumber }}</div></td></ng-container>
          <ng-container matColumnDef="issued"><th mat-header-cell *matHeaderCellDef>Issued</th><td mat-cell *matCellDef="let l">{{ l.issueDate | date: 'mediumDate' }}</td></ng-container>
          <ng-container matColumnDef="due"><th mat-header-cell *matHeaderCellDef>Due</th><td mat-cell *matCellDef="let l">{{ l.dueDate | date: 'mediumDate' }}</td></ng-container>
          <ng-container matColumnDef="status"><th mat-header-cell *matHeaderCellDef>Status</th>
            <td mat-cell *matCellDef="let l"><span class="chip" [class.ok]="l.status === 2" [class.bad]="l.isOverdue || l.status === 3">{{ statusLabel(l) }}</span></td></ng-container>
          <ng-container matColumnDef="actions"><th mat-header-cell *matHeaderCellDef></th>
            <td mat-cell *matCellDef="let l">
              @if (isOpen(l)) {
                <button mat-icon-button matTooltip="Renew" [disabled]="l.renewalCount >= l.maxRenewals" (click)="renew(l)"><mat-icon>autorenew</mat-icon></button>
                <button mat-icon-button matTooltip="Return" (click)="giveBack(l)"><mat-icon>assignment_return</mat-icon></button>
              }
            </td></ng-container>
          <tr mat-header-row *matHeaderRowDef="cols"></tr>
          <tr mat-row *matRowDef="let row; columns: cols"></tr>
        </table>
        @if (!loading() && loans().length === 0) { <div class="empty">No loans in this view.</div> }
        <mat-paginator [length]="total()" [pageSize]="pageSize" [pageIndex]="page() - 1" [pageSizeOptions]="[10, 25, 50]" (page)="onPage($event)" />
      </div>
    </div>
  `,
})
export class Loans {
  private readonly api = inject(CirculationApi);
  private readonly dialog = inject(MatDialog);
  private readonly notify = inject(Notify);

  protected readonly cols = ['book', 'member', 'issued', 'due', 'status', 'actions'];
  protected readonly loans = signal<LoanDto[]>([]);
  protected readonly total = signal(0);
  protected readonly loading = signal(false);
  protected readonly page = signal(1);
  protected readonly filter = signal<Filter>('active');
  protected pageSize = 10;

  constructor() { this.load(); }

  protected statusLabel(l: LoanDto): string { return l.isOverdue && l.status === LoanStatus.Active ? 'Overdue' : (LOAN_STATUS_LABEL[l.status] ?? String(l.status)); }
  protected isOpen(l: LoanDto): boolean { return l.status === LoanStatus.Active || l.status === LoanStatus.Overdue; }

  protected setFilter(f: Filter): void { this.filter.set(f); this.page.set(1); this.load(); }
  protected onPage(e: PageEvent): void { this.page.set(e.pageIndex + 1); this.pageSize = e.pageSize; this.load(); }

  protected load(): void {
    this.loading.set(true);
    const f = this.filter();
    const status = f === 'active' ? LoanStatus.Active : f === 'returned' ? LoanStatus.Returned : null;
    const overdue = f === 'overdue' ? true : null;
    this.api.loans(status, overdue, this.page(), this.pageSize).subscribe({
      next: (r) => { this.loans.set(r.items); this.total.set(r.totalCount); this.loading.set(false); },
      error: (e) => { this.notify.error(e); this.loading.set(false); },
    });
  }

  protected issue(): void {
    this.dialog.open(IssueDialog, { width: '520px', maxWidth: '95vw' }).afterClosed().subscribe((ok) => ok && this.load());
  }
  protected giveBack(l: LoanDto): void {
    this.dialog.open(ReturnDialog, { width: '460px', maxWidth: '95vw', data: l }).afterClosed().subscribe((ok) => ok && this.load());
  }
  protected renew(l: LoanDto): void {
    this.api.renew(l.id).subscribe({
      next: (r) => { this.notify.success(`Renewed. New due date ${new Date(r.dueDate).toLocaleDateString()}`); this.load(); },
      error: (e) => this.notify.error(e),
    });
  }
}
