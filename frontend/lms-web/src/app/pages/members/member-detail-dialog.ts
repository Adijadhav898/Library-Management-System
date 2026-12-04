import { CurrencyPipe, DatePipe } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule } from '@angular/material/dialog';
import { CirculationApi } from '../../core/api/circulation.api';
import { LOAN_STATUS_LABEL, LoanDto, MemberDto } from '../../core/models';
import { Notify } from '../../core/notify.service';

@Component({
  selector: 'app-member-detail-dialog',
  imports: [MatDialogModule, MatButtonModule, DatePipe, CurrencyPipe],
  template: `
    <h2 mat-dialog-title>{{ member.fullName || (member.firstName + ' ' + member.lastName) }}</h2>
    <mat-dialog-content>
      <div class="info">
        <span class="muted">Membership no.</span><span>{{ member.membershipNumber }}</span>
        <span class="muted">Email</span><span>{{ member.email }}</span>
        <span class="muted">Type</span><span>{{ member.memberTypeName }}</span>
        <span class="muted">Expires</span><span>{{ member.expiryDate ? (member.expiryDate | date: 'mediumDate') : '-' }}</span>
        <span class="muted">Status</span><span class="chip" [class.ok]="member.isActive" [class.bad]="!member.isActive">{{ member.isActive ? 'Active' : 'Inactive' }}</span>
        <span class="muted">Unpaid fines</span><span>{{ member.unpaidFines | currency }}</span>
      </div>
      <h3>Loans</h3>
      @for (l of loans(); track l.id) {
        <div class="row">
          <div><b>{{ l.bookTitle }}</b><div class="muted">{{ l.issueDate | date: 'mediumDate' }} to {{ l.dueDate | date: 'mediumDate' }}</div></div>
          <span class="chip" [class.ok]="l.status === 2" [class.bad]="l.isOverdue">{{ label(l) }}</span>
        </div>
      } @empty {
        <div class="empty">{{ loaded() ? 'No loans yet.' : 'Loading...' }}</div>
      }
    </mat-dialog-content>
    <mat-dialog-actions align="end"><button mat-button mat-dialog-close>Close</button></mat-dialog-actions>
  `,
  styles: `
    .info { display: grid; grid-template-columns: 130px 1fr; gap: 6px 12px; margin-bottom: 8px; align-items: center; }
    .row { display: flex; justify-content: space-between; align-items: center; gap: 12px; padding: 8px 0; border-bottom: 1px solid var(--mat-sys-outline-variant); }
    h3 { margin: 16px 0 4px; }
  `,
})
export class MemberDetailDialog {
  protected readonly member = inject<MemberDto>(MAT_DIALOG_DATA);
  private readonly api = inject(CirculationApi);
  private readonly notify = inject(Notify);
  protected readonly loans = signal<LoanDto[]>([]);
  protected readonly loaded = signal(false);

  constructor() {
    this.api.loans(null, null, 1, 50, this.member.id).subscribe({
      next: (r) => { this.loans.set(r.items); this.loaded.set(true); },
      error: (e) => { this.notify.error(e); this.loaded.set(true); },
    });
  }

  protected label(l: LoanDto): string { return l.isOverdue && l.status === 1 ? 'Overdue' : (LOAN_STATUS_LABEL[l.status] ?? String(l.status)); }
}
