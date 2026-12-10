import { Component, inject, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { MatTableModule } from '@angular/material/table';
import { debounceTime, distinctUntilChanged } from 'rxjs';
import { MemberApi } from '../../core/api/member.api';
import { MemberDto } from '../../core/models';
import { Notify } from '../../core/notify.service';
import { MemberFormDialog } from './member-form-dialog';
import { MemberDetailDialog } from './member-detail-dialog';

@Component({
  selector: 'app-members',
  imports: [ReactiveFormsModule, MatTableModule, MatPaginatorModule, MatButtonModule, MatIconModule, MatFormFieldModule, MatInputModule, MatProgressBarModule, MatSlideToggleModule],
  styles: `.clickable { cursor: pointer; } .clickable:hover { background: var(--mat-sys-surface-container-low); }`,
  template: `
    <div class="page">
      <div class="page-header">
        <h1>Members</h1>
        <button mat-flat-button (click)="add()"><mat-icon>person_add</mat-icon> Add member</button>
      </div>
      <div class="toolbar-row">
        <mat-form-field class="grow"><mat-label>Search name, email or membership no.</mat-label>
          <input matInput [formControl]="search" /><mat-icon matSuffix>search</mat-icon></mat-form-field>
      </div>
      @if (loading()) { <mat-progress-bar mode="indeterminate" /> }
      <div class="table-wrap">
        <table mat-table [dataSource]="members()">
          <ng-container matColumnDef="name"><th mat-header-cell *matHeaderCellDef>Member</th>
            <td mat-cell *matCellDef="let m"><b>{{ m.fullName || (m.firstName + ' ' + m.lastName) }}</b><div class="muted">{{ m.email }}</div></td></ng-container>
          <ng-container matColumnDef="no"><th mat-header-cell *matHeaderCellDef>Membership no.</th><td mat-cell *matCellDef="let m">{{ m.membershipNumber }}</td></ng-container>
          <ng-container matColumnDef="type"><th mat-header-cell *matHeaderCellDef>Type</th><td mat-cell *matCellDef="let m">{{ m.memberTypeName }}</td></ng-container>
          <ng-container matColumnDef="loans"><th mat-header-cell *matHeaderCellDef>Active loans</th><td mat-cell *matCellDef="let m">{{ m.activeLoansCount }}</td></ng-container>
          <ng-container matColumnDef="active"><th mat-header-cell *matHeaderCellDef>Active</th>
            <td mat-cell *matCellDef="let m" (click)="$event.stopPropagation()"><mat-slide-toggle [checked]="m.isActive" (change)="toggle(m)" /></td></ng-container>
          <tr mat-header-row *matHeaderRowDef="cols"></tr>
          <tr mat-row *matRowDef="let row; columns: cols" class="clickable" (click)="detail(row)"></tr>
        </table>
        @if (!loading() && members().length === 0) {
          <div class="empty">{{ search.value ? 'No members match your search.' : 'No members yet. Click "Add member" to register the first one.' }}</div>
        }
        <mat-paginator [length]="total()" [pageSize]="pageSize" [pageIndex]="page() - 1" [pageSizeOptions]="[10, 25, 50]" (page)="onPage($event)" />
      </div>
    </div>
  `,
})
export class Members {
  private readonly api = inject(MemberApi);
  private readonly dialog = inject(MatDialog);
  private readonly notify = inject(Notify);

  protected readonly cols = ['name', 'no', 'type', 'loans', 'active'];
  protected readonly members = signal<MemberDto[]>([]);
  protected readonly total = signal(0);
  protected readonly loading = signal(false);
  protected readonly page = signal(1);
  protected pageSize = 10;
  protected readonly search = new FormControl('', { nonNullable: true });

  constructor() {
    this.load();
    this.search.valueChanges.pipe(debounceTime(300), distinctUntilChanged()).subscribe(() => { this.page.set(1); this.load(); });
  }

  protected load(): void {
    this.loading.set(true);
    this.api.list(this.search.value, this.page(), this.pageSize).subscribe({
      next: (r) => { this.members.set(r.items); this.total.set(r.totalCount); this.loading.set(false); },
      error: (e) => { this.notify.error(e); this.loading.set(false); },
    });
  }

  protected onPage(e: PageEvent): void { this.page.set(e.pageIndex + 1); this.pageSize = e.pageSize; this.load(); }

  protected add(): void {
    this.dialog.open(MemberFormDialog, { width: '640px', maxWidth: '95vw' }).afterClosed().subscribe((ok) => ok && this.load());
  }

  protected detail(m: MemberDto): void {
    this.dialog.open(MemberDetailDialog, { width: '560px', maxWidth: '95vw', data: m });
  }

  protected toggle(m: MemberDto): void {
    this.api.toggleActive(m.id).subscribe({
      next: () => this.notify.success(m.isActive ? 'Member deactivated' : 'Member activated'),
      error: (e) => this.notify.error(e),
      complete: () => this.load(),
    });
  }
}
