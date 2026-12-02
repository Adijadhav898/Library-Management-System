import { inject, Injectable } from '@angular/core';
import { MatSnackBar } from '@angular/material/snack-bar';
import { errorMessage } from './http-utils';

@Injectable({ providedIn: 'root' })
export class Notify {
  private readonly snack = inject(MatSnackBar);

  success(message: string): void {
    this.snack.open(message, 'OK', { duration: 3000 });
  }

  error(err: unknown): void {
    this.snack.open(errorMessage(err), 'Close', { duration: 7000 });
  }
}
