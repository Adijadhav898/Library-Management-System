import { Component, inject, input, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { AuthService } from '../../core/auth.service';
import { errorMessage } from '../../core/http-utils';

@Component({
  selector: 'app-login',
  imports: [ReactiveFormsModule, MatCardModule, MatFormFieldModule, MatInputModule, MatButtonModule, MatIconModule, MatProgressSpinnerModule],
  template: `
    <div class="wrap">
      <mat-card class="card">
        <mat-card-header><mat-card-title><mat-icon>local_library</mat-icon> Library Management</mat-card-title>
          <mat-card-subtitle>Staff sign in</mat-card-subtitle></mat-card-header>
        <mat-card-content>
          <form [formGroup]="form" (ngSubmit)="submit()">
            <mat-form-field class="full-width">
              <mat-label>Email</mat-label>
              <input matInput type="email" formControlName="email" autocomplete="username" />
              @if (form.controls.email.hasError('required')) { <mat-error>Email is required</mat-error> }
              @else if (form.controls.email.hasError('email')) { <mat-error>Enter a valid email</mat-error> }
            </mat-form-field>
            <mat-form-field class="full-width">
              <mat-label>Password</mat-label>
              <input matInput [type]="hide() ? 'password' : 'text'" formControlName="password" autocomplete="current-password" />
              <button mat-icon-button matSuffix type="button" (click)="hide.set(!hide())" aria-label="Show password">
                <mat-icon>{{ hide() ? 'visibility_off' : 'visibility' }}</mat-icon>
              </button>
              <mat-error>Password is required</mat-error>
            </mat-form-field>
            @if (error()) { <p class="error-text">{{ error() }}</p> }
            <button mat-flat-button class="full-width" type="submit" [disabled]="form.invalid || busy()">
              @if (busy()) { <mat-spinner diameter="20" /> } @else { Sign in }
            </button>
          </form>
        </mat-card-content>
      </mat-card>
    </div>
  `,
  styles: `
    .wrap { min-height: 100vh; display: grid; place-items: center; padding: 16px; }
    .card { width: 100%; max-width: 400px; padding: 16px; }
    mat-card-title { display: flex; align-items: center; gap: 8px; }
    mat-card-content { margin-top: 24px; }
    button[type=submit] { height: 44px; }
  `,
})
export class Login {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly fb = inject(FormBuilder);

  readonly returnUrl = input<string>();
  protected readonly hide = signal(true);
  protected readonly busy = signal(false);
  protected readonly error = signal('');

  protected readonly form = this.fb.nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', Validators.required],
  });

  constructor() {
    if (this.auth.isLoggedIn() && this.auth.isStaff()) void this.router.navigateByUrl('/dashboard');
  }

  protected submit(): void {
    if (this.form.invalid) return;
    this.busy.set(true);
    this.error.set('');
    this.auth.login({ ...this.form.getRawValue(), rememberMe: false }).subscribe({
      next: () => {
        if (!this.auth.isStaff()) {
          this.auth.logout(false);
          this.error.set('This portal is for library staff (Admin or Librarian) only.');
          this.busy.set(false);
          return;
        }
        void this.router.navigateByUrl(this.returnUrl() || '/dashboard');
      },
      error: (e) => {
        this.error.set(errorMessage(e));
        this.busy.set(false);
      },
    });
  }
}
