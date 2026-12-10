import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { itemsOf } from '../../core/api/catalog.api';
import { MemberApi } from '../../core/api/member.api';
import { MemberTypeDto } from '../../core/models';
import { Notify } from '../../core/notify.service';

@Component({
  selector: 'app-member-form-dialog',
  imports: [ReactiveFormsModule, MatDialogModule, MatButtonModule, MatFormFieldModule, MatInputModule, MatSelectModule],
  template: `
    <h2 mat-dialog-title>Add member</h2>
    <mat-dialog-content>
      <form [formGroup]="form" class="form-grid">
        <mat-form-field><mat-label>First name</mat-label><input matInput formControlName="firstName" /></mat-form-field>
        <mat-form-field><mat-label>Last name</mat-label><input matInput formControlName="lastName" /></mat-form-field>
        <mat-form-field class="span-2"><mat-label>Email</mat-label><input matInput type="email" formControlName="email" />
          @if (form.controls.email.hasError('email')) { <mat-error>Enter a valid email</mat-error> }</mat-form-field>
        <mat-form-field><mat-label>Temporary password</mat-label><input matInput type="password" formControlName="password" autocomplete="new-password" />
          <mat-hint>Min 8 chars, upper, lower, digit, symbol</mat-hint></mat-form-field>
        <mat-form-field><mat-label>Phone</mat-label><input matInput formControlName="phoneNumber" /></mat-form-field>
        <mat-form-field><mat-label>Date of birth</mat-label><input matInput type="date" formControlName="dateOfBirth" /></mat-form-field>
        <mat-form-field><mat-label>Member type</mat-label>
          <mat-select formControlName="memberTypeId">@for (t of types(); track t.id) { <mat-option [value]="t.id">{{ t.name }} ({{ t.maxBooksAllowed }} books, {{ t.loanDurationDays }} days)</mat-option> }</mat-select>
        </mat-form-field>
      </form>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button mat-dialog-close>Cancel</button>
      <button mat-flat-button [disabled]="form.invalid || busy()" (click)="save()">Save</button>
    </mat-dialog-actions>
  `,
})
export class MemberFormDialog {
  private readonly api = inject(MemberApi);
  private readonly notify = inject(Notify);
  private readonly ref = inject(MatDialogRef<MemberFormDialog, boolean>);
  private readonly fb = inject(FormBuilder);

  protected readonly types = signal<MemberTypeDto[]>([]);
  protected readonly busy = signal(false);
  protected readonly form = this.fb.nonNullable.group({
    firstName: ['', Validators.required],
    lastName: ['', Validators.required],
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(8)]],
    phoneNumber: [''],
    dateOfBirth: ['', Validators.required],
    memberTypeId: ['', Validators.required],
  });

  constructor() {
    this.api.types().subscribe({ next: (t) => this.types.set(itemsOf(t)), error: (e) => this.notify.error(e) });
  }

  protected save(): void {
    if (this.form.invalid) return;
    this.busy.set(true);
    const v = this.form.getRawValue();
    this.api.register({ ...v, dateOfBirth: new Date(v.dateOfBirth).toISOString() }).subscribe({
      next: () => { this.notify.success('Member added'); this.ref.close(true); },
      error: (e) => { this.notify.error(e); this.busy.set(false); },
    });
  }
}
