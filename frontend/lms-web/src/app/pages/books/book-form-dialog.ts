import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { forkJoin } from 'rxjs';
import { CatalogApi, itemsOf } from '../../core/api/catalog.api';
import { AuthorDto, CategoryDto, PublisherDto } from '../../core/models';
import { Notify } from '../../core/notify.service';

@Component({
  selector: 'app-book-form-dialog',
  imports: [ReactiveFormsModule, MatDialogModule, MatButtonModule, MatFormFieldModule, MatInputModule, MatSelectModule],
  template: `
    <h2 mat-dialog-title>Add book</h2>
    <mat-dialog-content>
      <form [formGroup]="form" class="form-grid">
        <mat-form-field class="span-2"><mat-label>Title</mat-label><input matInput formControlName="title" /></mat-form-field>
        <mat-form-field><mat-label>ISBN</mat-label><input matInput formControlName="isbn" /></mat-form-field>
        <mat-form-field><mat-label>Publication year</mat-label><input matInput type="number" formControlName="publicationYear" /></mat-form-field>
        <mat-form-field><mat-label>Category</mat-label>
          <mat-select formControlName="categoryId">@for (c of categories(); track c.id) { <mat-option [value]="c.id">{{ c.name }}</mat-option> }</mat-select>
        </mat-form-field>
        <mat-form-field><mat-label>Publisher</mat-label>
          <mat-select formControlName="publisherId">@for (p of publishers(); track p.id) { <mat-option [value]="p.id">{{ p.name }}</mat-option> }</mat-select>
        </mat-form-field>
        <mat-form-field class="span-2"><mat-label>Authors</mat-label>
          <mat-select formControlName="authorIds" multiple>@for (a of authors(); track a.id) { <mat-option [value]="a.id">{{ a.fullName || (a.firstName + ' ' + a.lastName) }}</mat-option> }</mat-select>
        </mat-form-field>
        <mat-form-field><mat-label>Language</mat-label><input matInput formControlName="language" /></mat-form-field>
        <mat-form-field><mat-label>Pages</mat-label><input matInput type="number" formControlName="pages" /></mat-form-field>
        <mat-form-field class="span-2"><mat-label>Description</mat-label><textarea matInput rows="3" formControlName="description"></textarea></mat-form-field>
      </form>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button mat-dialog-close>Cancel</button>
      <button mat-flat-button [disabled]="form.invalid || busy()" (click)="save()">Save</button>
    </mat-dialog-actions>
  `,
})
export class BookFormDialog {
  private readonly api = inject(CatalogApi);
  private readonly notify = inject(Notify);
  private readonly ref = inject(MatDialogRef<BookFormDialog, boolean>);
  private readonly fb = inject(FormBuilder);

  protected readonly categories = signal<CategoryDto[]>([]);
  protected readonly publishers = signal<PublisherDto[]>([]);
  protected readonly authors = signal<AuthorDto[]>([]);
  protected readonly busy = signal(false);

  protected readonly form = this.fb.nonNullable.group({
    title: ['', Validators.required],
    isbn: ['', Validators.required],
    publicationYear: [null as number | null],
    categoryId: ['', Validators.required],
    publisherId: ['', Validators.required],
    authorIds: [[] as string[], Validators.required],
    language: ['English'],
    pages: [null as number | null],
    description: [''],
  });

  constructor() {
    forkJoin([this.api.categories(), this.api.publishers(), this.api.authors()]).subscribe({
      next: ([c, p, a]) => { this.categories.set(itemsOf(c)); this.publishers.set(itemsOf(p)); this.authors.set(itemsOf(a)); },
      error: (e) => this.notify.error(e),
    });
  }

  protected save(): void {
    if (this.form.invalid) return;
    this.busy.set(true);
    const v = this.form.getRawValue();
    this.api.createBook({
      title: v.title, isbn: v.isbn, publicationYear: v.publicationYear, categoryId: v.categoryId,
      publisherId: v.publisherId, authorIds: v.authorIds, language: v.language || null,
      pages: v.pages, description: v.description || null,
    }).subscribe({
      next: () => { this.notify.success('Book added'); this.ref.close(true); },
      error: (e) => { this.notify.error(e); this.busy.set(false); },
    });
  }
}
