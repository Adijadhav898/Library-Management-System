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
import { UserApi } from '../../core/api/user.api';
import { AuthService } from '../../core/auth.service';
import { UserDto } from '../../core/models';
import { Notify } from '../../core/notify.service';
import { StaffFormDialog } from './staff-form-dialog';

@Component({
  selector: 'app-staff',
  imports: [ReactiveFormsModule, MatTableModule, MatPaginatorModule, MatButtonModule, MatIconModule, MatFormFieldModule, MatInputModule, MatProgressBarModule, MatSlideToggleModule],
  template: `
    <div class="page">
      <div class="page-header">
        <h1>Staff and users</h1>
        <button mat-flat-button (click)="add()"><mat-icon>person_add</mat-icon> Add user</button>
      </div>
      <div class="toolbar-row">
        <mat-form-field class="grow"><mat-label>Search name or email</mat-label>
          <input matInput [formControl]="search" /><mat-icon matSuffix>search</mat-icon></mat-form-field>
      </div>
      @if (loading()) { <mat-progress-bar mode="indeterminate" /> }
      <div class="table-wrap">
        <table mat-table [dataSource]="users()">
          <ng-container matColumnDef="name"><th mat-header-cell *matHeaderCellDef>User</th>
            <td mat-cell *matCellDef="let u"><b>{{ u.firstName }} {{ u.lastName }}</b><div class="muted">{{ u.email }}</div></td></ng-container>
          <ng-container matColumnDef="roles"><th mat-header-cell *matHeaderCellDef>Roles</th>
            <td mat-cell *matCellDef="let u">@for (r of u.roles; track r) { <span class="chip">{{ r }}</span> }</td></ng-container>
          <ng-container matColumnDef="active"><th mat-header-cell *matHeaderCellDef>Active</th>
            <td mat-cell *matCellDef="let u"><mat-slide-toggle [checked]="u.isActive" [disabled]="u.id === me()?.id" (change)="toggle(u)" /></td></ng-container>
          <tr mat-header-row *matHeaderRowDef="cols"></tr>
          <tr mat-row *matRowDef="let row; columns: cols"></tr>
        </table>
        @if (!loading() && users().length === 0) { <div class="empty">No users found.</div> }
        <mat-paginator [length]="total()" [pageSize]="pageSize" [pageIndex]="page() - 1" [pageSizeOptions]="[10, 25, 50]" (page)="onPage($event)" />
      </div>
    </div>
  `,
})
export class Staff {
  private readonly api = inject(UserApi);
  private readonly dialog = inject(MatDialog);
  private readonly notify = inject(Notify);
  protected readonly me = inject(AuthService).user;

  protected readonly cols = ['name', 'roles', 'active'];
  protected readonly users = signal<UserDto[]>([]);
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
      next: (r) => { this.users.set(r.items); this.total.set(r.totalCount); this.loading.set(false); },
      error: (e) => { this.notify.error(e); this.loading.set(false); },
    });
  }

  protected onPage(e: PageEvent): void { this.page.set(e.pageIndex + 1); this.pageSize = e.pageSize; this.load(); }

  protected add(): void {
    this.dialog.open(StaffFormDialog, { width: '600px', maxWidth: '95vw' }).afterClosed().subscribe((ok) => ok && this.load());
  }

  protected toggle(u: UserDto): void {
    this.api.toggleActive(u.id).subscribe({
      next: () => this.notify.success(u.isActive ? 'User deactivated' : 'User activated'),
      error: (e) => this.notify.error(e),
      complete: () => this.load(),
    });
  }
}
