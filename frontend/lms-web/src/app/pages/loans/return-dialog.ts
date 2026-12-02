import { Component, inject, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { CirculationApi } from '../../core/api/circulation.api';
import { LoanDto } from '../../core/models';
import { Notify } from '../../core/notify.service';

@Component({
  selector: 'app-return-dialog',
  imports: [ReactiveFormsModule, MatDialogModule, MatButtonModule, MatFormFieldModule, MatInputModule, MatSelectModule],
  template: `
    <h2 mat-dialog-title>Return book</h2>
    <mat-dialog-content>
      <p><b>{{ loan.bookTitle }}</b><br /><span class="muted">{{ loan.memberName }}</span></p>
      @if (loan.daysOverdue > 0) { <p class="error-text">Overdue by {{ loan.daysOverdue }} day(s). A fine may be charged.</p> }
      <mat-form-field class="full-width"><mat-label>Condition</mat-label>
        <mat-select [formControl]="condition"><mat-option value="Good">Good</mat-option><mat-option value="Damaged">Damaged</mat-option><mat-option value="Lost">Lost</mat-option></mat-select></mat-form-field>
      <mat-form-field class="full-width"><mat-label>Notes (optional)</mat-label><input matInput [formControl]="notes" /></mat-form-field>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button mat-dialog-close>Cancel</button>
      <button mat-flat-button [disabled]="busy()" (click)="submit()">Return</button>
    </mat-dialog-actions>
  `,
})
export class ReturnDialog {
  protected readonly loan = inject<LoanDto>(MAT_DIALOG_DATA);
  private readonly api = inject(CirculationApi);
  private readonly notify = inject(Notify);
  private readonly ref = inject(MatDialogRef<ReturnDialog, boolean>);
  protected readonly condition = new FormControl('Good', { nonNullable: true });
  protected readonly notes = new FormControl('', { nonNullable: true });
  protected readonly busy = signal(false);

  protected submit(): void {
    this.busy.set(true);
    this.api.return({ loanId: this.loan.id, condition: this.condition.value, notes: this.notes.value || null }).subscribe({
      next: () => { this.notify.success('Book returned'); this.ref.close(true); },
      error: (e) => { this.notify.error(e); this.busy.set(false); },
    });
  }
}
