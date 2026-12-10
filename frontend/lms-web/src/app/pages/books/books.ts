import { Component, inject, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatTableModule } from '@angular/material/table';
import { MatTooltipModule } from '@angular/material/tooltip';
import { debounceTime, distinctUntilChanged } from 'rxjs';
import { CatalogApi } from '../../core/api/catalog.api';
import { AuthService } from '../../core/auth.service';
import { BookDto } from '../../core/models';
import { Notify } from '../../core/notify.service';
import { BookFormDialog } from './book-form-dialog';
import { CopyDialog } from './copy-dialog';
import { confirmDialog } from '../../shared/confirm-dialog';

@Component({
  selector: 'app-books',
  imports: [ReactiveFormsModule, MatTableModule, MatPaginatorModule, MatButtonModule, MatIconModule, MatFormFieldModule, MatInputModule, MatProgressBarModule, MatTooltipModule],
  template: `
    <div class="page">
      <div class="page-header">
        <h1>Books</h1>
        <button mat-flat-button (click)="add()"><mat-icon>add</mat-icon> Add book</button>
      </div>
      <div class="toolbar-row">
        <mat-form-field class="grow"><mat-label>Search title, ISBN or author</mat-label>
          <input matInput [formControl]="search" /><mat-icon matSuffix>search</mat-icon></mat-form-field>
      </div>
      @if (loading()) { <mat-progress-bar mode="indeterminate" /> }
      <div class="table-wrap">
        <table mat-table [dataSource]="books()">
          <ng-container matColumnDef="title"><th mat-header-cell *matHeaderCellDef>Title</th>
            <td mat-cell *matCellDef="let b"><b>{{ b.title }}</b><div class="muted">{{ authors(b) }}</div></td></ng-container>
          <ng-container matColumnDef="isbn"><th mat-header-cell *matHeaderCellDef>ISBN</th><td mat-cell *matCellDef="let b">{{ b.isbn }}</td></ng-container>
          <ng-container matColumnDef="category"><th mat-header-cell *matHeaderCellDef>Category</th><td mat-cell *matCellDef="let b">{{ b.categoryName }}</td></ng-container>
          <ng-container matColumnDef="copies"><th mat-header-cell *matHeaderCellDef>Available</th>
            <td mat-cell *matCellDef="let b"><span class="chip" [class.ok]="b.availableCopies > 0" [class.bad]="b.availableCopies === 0">{{ b.availableCopies }} / {{ b.totalCopies }}</span></td></ng-container>
          <ng-container matColumnDef="actions"><th mat-header-cell *matHeaderCellDef></th>
            <td mat-cell *matCellDef="let b">
              <button mat-icon-button matTooltip="Edit" (click)="edit(b)"><mat-icon>edit</mat-icon></button>
              <button mat-icon-button matTooltip="Manage copies" (click)="copies(b)"><mat-icon>library_add</mat-icon></button>
              @if (auth.isAdmin()) { <button mat-icon-button matTooltip="Delete" (click)="remove(b)"><mat-icon>delete</mat-icon></button> }
            </td></ng-container>
          <tr mat-header-row *matHeaderRowDef="cols"></tr>
          <tr mat-row *matRowDef="let row; columns: cols"></tr>
        </table>
        @if (!loading() && books().length === 0) {
          <div class="empty">{{ search.value ? 'No books match your search.' : 'No books yet. Click "Add book" to create the first one.' }}</div>
        }
        <mat-paginator [length]="total()" [pageSize]="pageSize" [pageIndex]="page() - 1" [pageSizeOptions]="[10, 25, 50]" (page)="onPage($event)" />
      </div>
    </div>
  `,
})
export class Books {
  private readonly api = inject(CatalogApi);
  private readonly dialog = inject(MatDialog);
  private readonly notify = inject(Notify);
  protected readonly auth = inject(AuthService);

  protected readonly cols = ['title', 'isbn', 'category', 'copies', 'actions'];
  protected readonly books = signal<BookDto[]>([]);
  protected readonly total = signal(0);
  protected readonly loading = signal(false);
  protected readonly page = signal(1);
  protected pageSize = 10;
  protected readonly search = new FormControl('', { nonNullable: true });

  constructor() {
    this.load();
    this.search.valueChanges.pipe(debounceTime(300), distinctUntilChanged()).subscribe(() => { this.page.set(1); this.load(); });
  }

  protected authors(b: BookDto): string { return (b.authors ?? []).map((a) => a.fullName || `${a.firstName} ${a.lastName}`).join(', '); }

  protected load(): void {
    this.loading.set(true);
    this.api.books(this.search.value, this.page(), this.pageSize).subscribe({
      next: (r) => { this.books.set(r.items); this.total.set(r.totalCount); this.loading.set(false); },
      error: (e) => { this.notify.error(e); this.loading.set(false); },
    });
  }

  protected onPage(e: PageEvent): void { this.page.set(e.pageIndex + 1); this.pageSize = e.pageSize; this.load(); }

  protected add(): void {
    this.dialog.open(BookFormDialog, { width: '640px', maxWidth: '95vw' }).afterClosed().subscribe((ok) => ok && this.load());
  }

  protected edit(b: BookDto): void {
    this.dialog.open(BookFormDialog, { width: '640px', maxWidth: '95vw', data: b }).afterClosed().subscribe((ok) => ok && this.load());
  }

  protected copies(b: BookDto): void {
    this.dialog.open(CopyDialog, { width: '560px', maxWidth: '95vw', data: b }).afterClosed().subscribe(() => this.load());
  }

  protected remove(b: BookDto): void {
    confirmDialog(this.dialog, { title: 'Delete book', message: `Delete "${b.title}"? This cannot be undone.`, confirmText: 'Delete' }).subscribe((yes) => {
      if (!yes) return;
      this.api.deleteBook(b.id).subscribe({
        next: () => { this.notify.success('Book deleted'); this.load(); },
        error: (e) => this.notify.error(e),
      });
    });
  }
}
