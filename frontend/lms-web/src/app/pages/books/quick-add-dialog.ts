import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { Observable } from 'rxjs';
import { CatalogApi } from '../../core/api/catalog.api';
import { AuthorDto, CategoryDto, PublisherDto } from '../../core/models';
import { Notify } from '../../core/notify.service';

export type QuickKind = 'author' | 'publisher' | 'category';
export interface QuickAddResult { kind: QuickKind; item: AuthorDto | PublisherDto | CategoryDto; }

@Component({
  selector: 'app-quick-add-dialog',
  imports: [ReactiveFormsModule, MatDialogModule, MatButtonModule, MatFormFieldModule, MatInputModule],
  template: `
    <h2 mat-dialog-title>New {{ kind }}</h2>
    <mat-dialog-content>
      <form [formGroup]="form">
        @switch (kind) {
          @case ('author') {
            <mat-form-field class="full-width"><mat-label>First name</mat-label><input matInput formControlName="firstName" /></mat-form-field>
            <mat-form-field class="full-width"><mat-label>Last name</mat-label><input matInput formControlName="lastName" /></mat-form-field>
            <mat-form-field class="full-width"><mat-label>Nationality (optional)</mat-label><input matInput formControlName="nationality" /></mat-form-field>
          }
          @case ('publisher') {
            <mat-form-field class="full-width"><mat-label>Name</mat-label><input matInput formControlName="name" /></mat-form-field>
            <mat-form-field class="full-width"><mat-label>Email (optional)</mat-label><input matInput type="email" formControlName="email" /></mat-form-field>
            <mat-form-field class="full-width"><mat-label>Website (optional)</mat-label><input matInput formControlName="website" /></mat-form-field>
          }
          @case ('category') {
            <mat-form-field class="full-width"><mat-label>Name</mat-label><input matInput formControlName="name" /></mat-form-field>
            <mat-form-field class="full-width"><mat-label>Description (optional)</mat-label><input matInput formControlName="description" /></mat-form-field>
          }
        }
      </form>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button mat-dialog-close>Cancel</button>
      <button mat-flat-button [disabled]="form.invalid || busy()" (click)="save()">Create</button>
    </mat-dialog-actions>
  `,
})
export class QuickAddDialog {
  protected readonly kind = inject<{ kind: QuickKind }>(MAT_DIALOG_DATA).kind;
  private readonly api = inject(CatalogApi);
  private readonly notify = inject(Notify);
  private readonly ref = inject(MatDialogRef<QuickAddDialog, QuickAddResult>);
  protected readonly busy = signal(false);

  protected readonly form = inject(FormBuilder).nonNullable.group({
    firstName: [''], lastName: [''], nationality: [''],
    name: [''], email: [''], website: [''], description: [''],
  });

  constructor() {
    const required = this.kind === 'author' ? ['firstName', 'lastName'] : ['name'];
    for (const key of required) this.form.get(key)!.addValidators(Validators.required);
    if (this.kind === 'publisher') this.form.controls.email.addValidators(Validators.email);
    this.form.updateValueAndValidity();
  }

  protected save(): void {
    const v = this.form.getRawValue();
    this.busy.set(true);
    let call: Observable<AuthorDto | PublisherDto | CategoryDto>;
    if (this.kind === 'author') {
      call = this.api.createAuthor({ firstName: v.firstName, lastName: v.lastName, nationality: v.nationality || null });
    } else if (this.kind === 'publisher') {
      call = this.api.createPublisher({ name: v.name, email: v.email || null, website: v.website || null });
    } else {
      call = this.api.createCategory({ name: v.name, description: v.description || null, displayOrder: 0 });
    }
    call.subscribe({
      next: (item) => { this.notify.success(`${this.kind[0].toUpperCase()}${this.kind.slice(1)} created`); this.ref.close({ kind: this.kind, item } satisfies QuickAddResult); },
      error: (e) => { this.notify.error(e); this.busy.set(false); },
    });
  }
}
