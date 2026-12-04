import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { UserApi } from '../../core/api/user.api';
import { RoleDto } from '../../core/models';
import { Notify } from '../../core/notify.service';

@Component({
  selector: 'app-staff-form-dialog',
  imports: [ReactiveFormsModule, MatDialogModule, MatButtonModule, MatFormFieldModule, MatInputModule, MatSelectModule],
  template: `
    <h2 mat-dialog-title>Add staff user</h2>
    <mat-dialog-content>
      <form [formGroup]="form" class="form-grid">
        <mat-form-field><mat-label>First name</mat-label><input matInput formControlName="firstName" /></mat-form-field>
        <mat-form-field><mat-label>Last name</mat-label><input matInput formControlName="lastName" /></mat-form-field>
        <mat-form-field class="span-2"><mat-label>Email</mat-label><input matInput type="email" formControlName="email" /></mat-form-field>
        <mat-form-field><mat-label>Temporary password</mat-label><input matInput type="password" formControlName="password" autocomplete="new-password" />
          <mat-hint>Min 8 chars, upper, lower, digit, symbol</mat-hint></mat-form-field>
        <mat-form-field><mat-label>Role</mat-label>
          <mat-select formControlName="roleId">@for (r of roles(); track r.id) { <mat-option [value]="r.id">{{ r.name }}</mat-option> }</mat-select>
        </mat-form-field>
        <mat-form-field class="span-2"><mat-label>Phone (optional)</mat-label><input matInput formControlName="phoneNumber" /></mat-form-field>
      </form>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button mat-dialog-close>Cancel</button>
      <button mat-flat-button [disabled]="form.invalid || busy()" (click)="save()">Create</button>
    </mat-dialog-actions>
  `,
})
export class StaffFormDialog {
  private readonly api = inject(UserApi);
  private readonly notify = inject(Notify);
  private readonly ref = inject(MatDialogRef<StaffFormDialog, boolean>);

  protected readonly roles = signal<RoleDto[]>([]);
  protected readonly busy = signal(false);
  protected readonly form = inject(FormBuilder).nonNullable.group({
    firstName: ['', Validators.required],
    lastName: ['', Validators.required],
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(8)]],
    roleId: ['', Validators.required],
    phoneNumber: [''],
  });

  constructor() {
    this.api.roles().subscribe({
      next: (roles) => {
        this.roles.set(roles);
        const librarian = roles.find((r) => r.name === 'Librarian');
        if (librarian) this.form.controls.roleId.setValue(librarian.id);
      },
      error: (e) => this.notify.error(e),
    });
  }

  protected save(): void {
    if (this.form.invalid) return;
    this.busy.set(true);
    const v = this.form.getRawValue();
    this.api.create({
      email: v.email, password: v.password, firstName: v.firstName, lastName: v.lastName,
      phoneNumber: v.phoneNumber || null, roleIds: [v.roleId], isActive: true,
    }).subscribe({
      next: () => { this.notify.success('User created'); this.ref.close(true); },
      error: (e) => { this.notify.error(e); this.busy.set(false); },
    });
  }
}
