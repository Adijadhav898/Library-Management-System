import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { CatalogApi, itemsOf } from '../../core/api/catalog.api';
import { BookCopyDto, BookDto, COPY_STATUS_LABEL, CopyStatus } from '../../core/models';
import { Notify } from '../../core/notify.service';

@Component({
  selector: 'app-copy-dialog',
  imports: [ReactiveFormsModule, MatDialogModule, MatButtonModule, MatFormFieldModule, MatInputModule],
  template: `
    <h2 mat-dialog-title>Copies: {{ book.title }}</h2>
    <mat-dialog-content>
      <div class="list">
        @for (c of copies(); track c.id) {
          <div class="row"><b>{{ c.copyNumber }}</b><span class="muted">{{ c.location }}</span>
            <span class="chip" [class.ok]="c.status === 1">{{ label(c.status) }}</span></div>
        } @empty { <div class="empty">No copies yet. Add one below.</div> }
      </div>
      <form [formGroup]="form" class="form-grid">
        <mat-form-field><mat-label>Copy number</mat-label><input matInput formControlName="copyNumber" /></mat-form-field>
        <mat-form-field><mat-label>Location (shelf)</mat-label><input matInput formControlName="location" /></mat-form-field>
        <mat-form-field class="span-2"><mat-label>Barcode</mat-label><input matInput formControlName="barcode" /></mat-form-field>
      </form>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button mat-dialog-close>Close</button>
      <button mat-flat-button [disabled]="form.invalid || busy()" (click)="add()">Add copy</button>
    </mat-dialog-actions>
  `,
  styles: `.row { display:flex; gap:12px; align-items:center; padding:8px 0; border-bottom:1px solid var(--mat-sys-outline-variant);} .row .muted{flex:1;} .list{margin-bottom:16px;}`,
})
export class CopyDialog {
  protected readonly book = inject<BookDto>(MAT_DIALOG_DATA);
  private readonly api = inject(CatalogApi);
  private readonly notify = inject(Notify);
  private readonly fb = inject(FormBuilder);

  protected readonly copies = signal<BookCopyDto[]>([]);
  protected readonly busy = signal(false);

  protected readonly form = this.fb.nonNullable.group({
    copyNumber: ['', Validators.required],
    location: [''],
    barcode: [''],
  });

  constructor() {
    this.load();
  }

  protected label(s: number): string { return COPY_STATUS_LABEL[s] ?? String(s); }

  private load(): void {
    this.api.copies(this.book.id).subscribe({ next: (c) => this.copies.set(itemsOf(c)), error: (e) => this.notify.error(e) });
  }

  protected add(): void {
    const v = this.form.getRawValue();
    this.busy.set(true);
    this.api.createCopy({
      bookId: this.book.id, copyNumber: v.copyNumber, location: v.location || null, barcode: v.barcode || null,
      acquisitionDate: new Date().toISOString(), cost: 0, condition: 'Good', status: CopyStatus.Available,
    }).subscribe({
      next: () => {
        this.notify.success('Copy added');
        this.form.reset({ copyNumber: '', location: v.location, barcode: '' });
        this.busy.set(false);
        this.load();
      },
      error: (e) => { this.notify.error(e); this.busy.set(false); },
    });
  }
}
