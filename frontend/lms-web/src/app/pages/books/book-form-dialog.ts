import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialog, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatTooltipModule } from '@angular/material/tooltip';
import { forkJoin } from 'rxjs';
import { CatalogApi, itemsOf } from '../../core/api/catalog.api';
import { AuthorDto, BookDto, CategoryDto, CreateBookRequest, PublisherDto } from '../../core/models';
import { Notify } from '../../core/notify.service';
import { QuickAddDialog, QuickAddResult, QuickKind } from './quick-add-dialog';

@Component({
  selector: 'app-book-form-dialog',
  imports: [ReactiveFormsModule, MatDialogModule, MatButtonModule, MatFormFieldModule, MatInputModule, MatSelectModule, MatIconModule, MatTooltipModule],
  template: `
    <h2 mat-dialog-title>{{ book ? 'Edit book' : 'Add book' }}</h2>
    <mat-dialog-content>
      <form [formGroup]="form" class="form-grid">
        <mat-form-field class="span-2"><mat-label>Title</mat-label><input matInput formControlName="title" /></mat-form-field>
        <mat-form-field><mat-label>ISBN</mat-label><input matInput formControlName="isbn" /></mat-form-field>
        <mat-form-field><mat-label>Publication year</mat-label><input matInput type="number" formControlName="publicationYear" /></mat-form-field>
        <mat-form-field><mat-label>Category</mat-label>
          <mat-select formControlName="categoryId">@for (c of categories(); track c.id) { <mat-option [value]="c.id">{{ c.name }}</mat-option> }</mat-select>
          <button mat-icon-button matSuffix type="button" matTooltip="New category" (click)="quickAdd('category', $event)"><mat-icon>add</mat-icon></button>
        </mat-form-field>
        <mat-form-field><mat-label>Publisher</mat-label>
          <mat-select formControlName="publisherId">@for (p of publishers(); track p.id) { <mat-option [value]="p.id">{{ p.name }}</mat-option> }</mat-select>
          <button mat-icon-button matSuffix type="button" matTooltip="New publisher" (click)="quickAdd('publisher', $event)"><mat-icon>add</mat-icon></button>
        </mat-form-field>
        <mat-form-field class="span-2"><mat-label>Authors</mat-label>
          <mat-select formControlName="authorIds" multiple>@for (a of authors(); track a.id) { <mat-option [value]="a.id">{{ a.fullName || (a.firstName + ' ' + a.lastName) }}</mat-option> }</mat-select>
          <button mat-icon-button matSuffix type="button" matTooltip="New author" (click)="quickAdd('author', $event)"><mat-icon>add</mat-icon></button>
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
  private readonly dialog = inject(MatDialog);
  private readonly ref = inject(MatDialogRef<BookFormDialog, boolean>);
  private readonly fb = inject(FormBuilder);
  /** Set when editing an existing book. */
  protected readonly book = inject<BookDto | null>(MAT_DIALOG_DATA, { optional: true });

  protected readonly categories = signal<CategoryDto[]>([]);
  protected readonly publishers = signal<PublisherDto[]>([]);
  protected readonly authors = signal<AuthorDto[]>([]);
  protected readonly busy = signal(false);

  protected readonly form = this.fb.nonNullable.group({
    title: [this.book?.title ?? '', Validators.required],
    isbn: [this.book?.isbn ?? '', Validators.required],
    publicationYear: [this.book?.publicationYear ?? (null as number | null)],
    categoryId: [this.book?.categoryId ?? '', Validators.required],
    publisherId: [this.book?.publisherId ?? '', Validators.required],
    authorIds: [(this.book?.authors ?? []).map((a) => a.id), Validators.required],
    language: [this.book?.language ?? 'English'],
    pages: [this.book?.pages ?? (null as number | null)],
    description: [this.book?.description ?? ''],
  });

  constructor() {
    forkJoin([this.api.categories(), this.api.publishers(), this.api.authors()]).subscribe({
      next: ([c, p, a]) => { this.categories.set(itemsOf(c)); this.publishers.set(itemsOf(p)); this.authors.set(itemsOf(a)); },
      error: (e) => this.notify.error(e),
    });
  }

  /** Creates a new author / publisher / category and selects it in the form. */
  protected quickAdd(kind: QuickKind, event: Event): void {
    event.stopPropagation();
    this.dialog.open(QuickAddDialog, { width: '420px', maxWidth: '95vw', data: { kind } }).afterClosed().subscribe((res?: QuickAddResult) => {
      if (!res) return;
      if (res.kind === 'category') {
        const item = res.item as CategoryDto;
        this.categories.update((l) => [...l, item]);
        this.form.controls.categoryId.setValue(item.id);
      } else if (res.kind === 'publisher') {
        const item = res.item as PublisherDto;
        this.publishers.update((l) => [...l, item]);
        this.form.controls.publisherId.setValue(item.id);
      } else {
        const item = res.item as AuthorDto;
        this.authors.update((l) => [...l, item]);
        this.form.controls.authorIds.setValue([...this.form.controls.authorIds.value, item.id]);
      }
    });
  }

  protected save(): void {
    if (this.form.invalid) return;
    this.busy.set(true);
    const v = this.form.getRawValue();
    const body: CreateBookRequest = {
      title: v.title, isbn: v.isbn, publicationYear: v.publicationYear, categoryId: v.categoryId,
      publisherId: v.publisherId, authorIds: v.authorIds, language: v.language || null,
      pages: v.pages, description: v.description || null,
    };
    const call = this.book ? this.api.updateBook(this.book.id, body) : this.api.createBook(body);
    call.subscribe({
      next: () => { this.notify.success(this.book ? 'Book updated' : 'Book added'); this.ref.close(true); },
      error: (e) => { this.notify.error(e); this.busy.set(false); },
    });
  }
}
