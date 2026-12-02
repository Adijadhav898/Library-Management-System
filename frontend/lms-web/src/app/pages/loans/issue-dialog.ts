import { Component, inject, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { MatAutocompleteModule } from '@angular/material/autocomplete';
import { MatButtonModule } from '@angular/material/button';
import { MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { debounceTime, distinctUntilChanged, filter, switchMap, of, catchError } from 'rxjs';
import { CatalogApi, itemsOf } from '../../core/api/catalog.api';
import { CirculationApi } from '../../core/api/circulation.api';
import { MemberApi } from '../../core/api/member.api';
import { BookCopyDto, BookSummaryDto, CopyStatus, MemberDto } from '../../core/models';
import { Notify } from '../../core/notify.service';

@Component({
  selector: 'app-issue-dialog',
  imports: [ReactiveFormsModule, MatDialogModule, MatButtonModule, MatFormFieldModule, MatInputModule, MatAutocompleteModule, MatSelectModule],
  template: `
    <h2 mat-dialog-title>Issue book</h2>
    <mat-dialog-content>
      <mat-form-field class="full-width"><mat-label>Member (type to search)</mat-label>
        <input matInput [formControl]="memberCtl" [matAutocomplete]="memAuto" />
        <mat-autocomplete #memAuto="matAutocomplete" [displayWith]="memberName" (optionSelected)="member.set($event.option.value)">
          @for (m of members(); track m.id) { <mat-option [value]="m">{{ memberName(m) }} · {{ m.membershipNumber }}</mat-option> }
        </mat-autocomplete></mat-form-field>
      <mat-form-field class="full-width"><mat-label>Book (type to search)</mat-label>
        <input matInput [formControl]="bookCtl" [matAutocomplete]="bookAuto" />
        <mat-autocomplete #bookAuto="matAutocomplete" [displayWith]="bookName" (optionSelected)="pickBook($event.option.value)">
          @for (b of books(); track b.id) { <mat-option [value]="b">{{ b.title }} ({{ b.availableCopies }} available)</mat-option> }
        </mat-autocomplete></mat-form-field>
      @if (book()) {
        <mat-form-field class="full-width"><mat-label>Copy</mat-label>
          <mat-select [formControl]="copyCtl">
            @for (c of copies(); track c.id) { <mat-option [value]="c.id">{{ c.copyNumber }} {{ c.location ? '· ' + c.location : '' }}</mat-option> }
          </mat-select>
          @if (copies().length === 0) { <mat-hint>No available copies of this book</mat-hint> }
        </mat-form-field>
      }
      <mat-form-field class="full-width"><mat-label>Notes (optional)</mat-label><input matInput [formControl]="notesCtl" /></mat-form-field>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button mat-dialog-close>Cancel</button>
      <button mat-flat-button [disabled]="!member() || !copyCtl.value || busy()" (click)="issue()">Issue</button>
    </mat-dialog-actions>
  `,
})
export class IssueDialog {
  private readonly circ = inject(CirculationApi);
  private readonly catalog = inject(CatalogApi);
  private readonly memberApi = inject(MemberApi);
  private readonly notify = inject(Notify);
  private readonly ref = inject(MatDialogRef<IssueDialog, boolean>);

  protected readonly memberCtl = new FormControl<string | MemberDto>('', { nonNullable: true });
  protected readonly bookCtl = new FormControl<string | BookSummaryDto>('', { nonNullable: true });
  protected readonly copyCtl = new FormControl<string>('', { nonNullable: true });
  protected readonly notesCtl = new FormControl('', { nonNullable: true });

  protected readonly members = signal<MemberDto[]>([]);
  protected readonly books = signal<BookSummaryDto[]>([]);
  protected readonly copies = signal<BookCopyDto[]>([]);
  protected readonly member = signal<MemberDto | null>(null);
  protected readonly book = signal<BookSummaryDto | null>(null);
  protected readonly busy = signal(false);

  constructor() {
    this.memberCtl.valueChanges.pipe(
      filter((v): v is string => typeof v === 'string'),
      debounceTime(250), distinctUntilChanged(),
      switchMap((q) => { this.member.set(null); return q.length < 2 ? of(null) : this.memberApi.list(q, 1, 8).pipe(catchError(() => of(null))); }),
    ).subscribe((r) => this.members.set(r?.items ?? []));

    this.bookCtl.valueChanges.pipe(
      filter((v): v is string => typeof v === 'string'),
      debounceTime(250), distinctUntilChanged(),
      switchMap((q) => { this.book.set(null); this.copies.set([]); this.copyCtl.reset(''); return q.length < 2 ? of([]) : this.circ.searchBooks(q).pipe(catchError(() => of([]))); }),
    ).subscribe((r) => this.books.set(r));
  }

  protected memberName = (m: MemberDto | string | null): string =>
    !m ? '' : typeof m === 'string' ? m : (m.fullName || `${m.firstName} ${m.lastName}`);
  protected bookName = (b: BookSummaryDto | string | null): string => (!b ? '' : typeof b === 'string' ? b : b.title);

  protected pickBook(b: BookSummaryDto): void {
    this.book.set(b);
    this.catalog.copies(b.id, CopyStatus.Available).subscribe({
      next: (c) => {
        const available = itemsOf(c).filter((x) => x.status === CopyStatus.Available);
        this.copies.set(available);
        if (available.length) this.copyCtl.setValue(available[0].id);
      },
      error: (e) => this.notify.error(e),
    });
  }

  protected issue(): void {
    const m = this.member();
    if (!m) return;
    this.busy.set(true);
    this.circ.issue({ memberId: m.id, bookCopyId: this.copyCtl.value, notes: this.notesCtl.value || null }).subscribe({
      next: (loan) => { this.notify.success(`Issued. Due ${new Date(loan.dueDate).toLocaleDateString()}`); this.ref.close(true); },
      error: (e) => { this.notify.error(e); this.busy.set(false); },
    });
  }
}
