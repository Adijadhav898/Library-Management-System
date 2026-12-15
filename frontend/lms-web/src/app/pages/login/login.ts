import { Component, inject, input, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { AuthService } from '../../core/auth.service';
import { errorMessage } from '../../core/http-utils';

interface Spine {
  readonly width: number;
  readonly height: number;
  readonly color: string;
  readonly band: boolean;
  readonly lean: boolean;
  readonly delay: number;
}

const SPINE_COLORS = [
  '#5b2a2a', // oxblood
  '#1f3b57', // navy
  '#7a5c2e', // tan
  '#2f4f3e', // moss
  '#8a6a2b', // ochre
  '#3a2f4f', // plum
  '#4b3a2a', // umber
  '#6b3b2e', // rust
  '#394b6b', // slate
  '#44312a', // walnut
] as const;

const SHELF_ROWS = 3;
const SPINES_PER_ROW = 56;

/** Small seeded RNG so the shelf looks the same on every load (and on the server). */
function mulberry32(seed: number): () => number {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function buildShelves(): Spine[][] {
  const random = mulberry32(1962);
  return Array.from({ length: SHELF_ROWS }, (_, row) =>
    Array.from({ length: SPINES_PER_ROW }, (_, index) => ({
      width: 20 + Math.round(random() * 26),
      height: 52 + Math.round(random() * 40),
      color: SPINE_COLORS[Math.floor(random() * SPINE_COLORS.length)],
      band: random() > 0.55,
      lean: row === 1 && index === 21,
      delay: row * 140 + index * 14,
    })),
  );
}

@Component({
  selector: 'app-login',
  imports: [ReactiveFormsModule, RouterLink, MatIconModule],
  template: `
    <div class="shelf" aria-hidden="true">
      @for (row of shelves; track $index) {
        <div class="row">
          @for (spine of row; track $index) {
            <i
              class="spine"
              [class.band]="spine.band"
              [class.lean]="spine.lean"
              [style.width.px]="spine.width"
              [style.height.%]="spine.height"
              [style.background-color]="spine.color"
              [style.animation-delay.ms]="spine.delay"
            ></i>
          }
        </div>
      }
    </div>

    <main class="stage">
      <section class="card" aria-labelledby="login-title">
        <header class="masthead">
          <mat-icon aria-hidden="true">local_library</mat-icon>
          <span>Library Management</span>
        </header>

        <h1 id="login-title">Staff sign in</h1>
        <p class="lede">Admins and librarians only.</p>

        <form [formGroup]="form" (ngSubmit)="submit()" novalidate>
          <div class="field">
            <label for="email">Email</label>
            <input
              id="email"
              type="email"
              formControlName="email"
              autocomplete="username"
              inputmode="email"
              autocapitalize="none"
              spellcheck="false"
              [attr.aria-invalid]="emailError() ? true : null"
              [attr.aria-describedby]="emailError() ? 'email-error' : null"
            />
            @if (emailError(); as message) {
              <p class="field-error" id="email-error">{{ message }}</p>
            }
          </div>

          <div class="field">
            <label for="password">Password</label>
            <div class="pw">
              <input
                id="password"
                [type]="hide() ? 'password' : 'text'"
                formControlName="password"
                autocomplete="current-password"
                [attr.aria-invalid]="passwordError() ? true : null"
                [attr.aria-describedby]="passwordError() ? 'password-error' : null"
              />
              <button
                class="reveal"
                type="button"
                (click)="hide.set(!hide())"
                [attr.aria-label]="hide() ? 'Show password' : 'Hide password'"
              >
                {{ hide() ? 'Show' : 'Hide' }}
              </button>
            </div>
            @if (passwordError(); as message) {
              <p class="field-error" id="password-error">{{ message }}</p>
            }
          </div>

          @if (error()) {
            <p class="form-error" role="alert">{{ error() }}</p>
          }

          <button class="stamp" type="submit" [disabled]="busy()">
            @if (busy()) {
              <span class="spin" aria-hidden="true"></span>
              <span>Signing in</span>
            } @else {
              Sign in
            }
          </button>
        </form>

        <a class="home" routerLink="/">Back to home</a>
      </section>
    </main>
  `,
  styles: `
    :host {
      --shelf: #0e2b24;
      --shelf-deep: #081c17;
      --stock: #ece3cb;
      --stock-edge: #cdbf9a;
      --ink: #1b1a17;
      --ink-soft: #5b5648;
      --rule: #b3a684;
      --stamp: #2f3a8f;
      --stamp-deep: #1d2563;
      --brass: #c9a24d;
      --alarm: #a3261f;
      --serif: 'Libre Caslon Text', Georgia, 'Times New Roman', serif;
      --typed: 'Courier Prime', 'Courier New', monospace;
      --grain: url("data:image/svg+xml;utf8,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='2' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 .3 0 0 0 0 .25 0 0 0 0 .15 0 0 0 .09 0'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E");

      display: block;
      position: relative;
      min-height: 100vh;
      min-height: 100dvh;
      background: var(--shelf);
      overflow-x: hidden;
    }

    /* ---- Bookshelf backdrop ---- */
    .shelf {
      position: fixed;
      inset: 0;
      display: flex;
      flex-direction: column;
      background: var(--shelf);
    }

    .shelf::after {
      content: '';
      position: absolute;
      inset: 0;
      pointer-events: none;
      background: radial-gradient(
        ellipse 60% 55% at 50% 50%,
        rgba(8, 28, 23, 0.92),
        rgba(8, 28, 23, 0.55) 55%,
        rgba(8, 28, 23, 0.15)
      );
    }

    .row {
      position: relative;
      flex: 1 1 0;
      min-height: 0;
      display: flex;
      align-items: flex-end;
      gap: 2px;
      padding-bottom: 12px;
      overflow: hidden;
    }

    .row::after {
      content: '';
      position: absolute;
      left: 0;
      right: 0;
      bottom: 0;
      height: 12px;
      background: linear-gradient(#5a3e26, #2b1d11);
      box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.08);
    }

    .spine {
      display: block;
      position: relative;
      flex: none;
      border-radius: 2px 2px 0 0;
      background-image: linear-gradient(
        90deg,
        rgba(255, 255, 255, 0.1),
        rgba(255, 255, 255, 0) 30%,
        rgba(0, 0, 0, 0.28)
      );
      animation: rise 0.6s cubic-bezier(0.2, 0.7, 0.2, 1) both;
    }

    .spine.band::before,
    .spine.band::after {
      content: '';
      position: absolute;
      left: 0;
      right: 0;
      background: var(--brass);
      opacity: 0.5;
    }
    .spine.band::before {
      top: 12%;
      height: 3px;
    }
    .spine.band::after {
      top: 17%;
      height: 1px;
    }

    .spine.lean {
      transform: rotate(7deg);
      transform-origin: 0 100%;
      margin-right: 16px;
    }

    /* ---- Library card ---- */
    .stage {
      position: relative;
      z-index: 1;
      min-height: 100vh;
      min-height: 100dvh;
      box-sizing: border-box;
      display: grid;
      place-items: center;
      padding: 32px 16px;
    }

    .card {
      width: 100%;
      max-width: 420px;
      box-sizing: border-box;
      padding: 28px 32px 26px;
      color: var(--ink);
      font-family: var(--serif);
      background-color: var(--stock);
      background-image: var(--grain);
      border-radius: 6px;
      box-shadow:
        0 2px 0 var(--stock-edge),
        0 3px 0 rgba(0, 0, 0, 0.25),
        0 36px 60px -24px rgba(0, 0, 0, 0.75);
      animation: settle 0.5s ease-out 0.7s both;
    }

    .masthead {
      display: flex;
      align-items: center;
      gap: 8px;
      margin-bottom: 20px;
      padding-bottom: 14px;
      border-bottom: 3px double #8d8264;
      font-size: 15px;
      font-weight: 700;
      letter-spacing: 0.02em;
    }

    .masthead mat-icon {
      width: 22px;
      height: 22px;
      font-size: 22px;
      color: var(--stamp);
    }

    h1 {
      margin: 0;
      font-size: 34px;
      font-weight: 400;
      line-height: 1.1;
      letter-spacing: -0.01em;
    }

    .lede {
      margin: 6px 0 26px;
      font-size: 16px;
      font-style: italic;
      line-height: 1.5;
      color: var(--ink-soft);
    }

    /* ---- Fields: typed on ruled lines ---- */
    .field {
      margin-bottom: 22px;
    }

    label {
      display: block;
      margin-bottom: 2px;
      font-size: 15px;
      font-style: italic;
      color: var(--ink-soft);
    }

    input {
      display: block;
      width: 100%;
      box-sizing: border-box;
      padding: 8px 0 6px;
      font: 400 17px/1.3 var(--typed);
      color: var(--ink);
      background: transparent;
      border: 0;
      border-bottom: 1.5px solid var(--rule);
      border-radius: 0;
      outline: none;
      transition: border-color 0.15s;
    }

    input:hover {
      border-bottom-color: #8d8264;
    }

    input:focus-visible {
      border-bottom-color: var(--stamp);
      box-shadow: 0 2px 0 0 var(--stamp);
    }

    input[aria-invalid='true'] {
      border-bottom-color: var(--alarm);
    }

    input:-webkit-autofill {
      -webkit-text-fill-color: var(--ink);
      box-shadow: inset 0 0 0 40px var(--stock);
      transition: background-color 9999s;
    }

    .pw {
      position: relative;
    }

    .pw input {
      padding-right: 64px;
    }

    .reveal {
      position: absolute;
      right: 0;
      bottom: 0;
      padding: 10px 6px;
      font: italic 15px var(--serif);
      color: var(--stamp);
      background: none;
      border: 0;
      cursor: pointer;
      text-decoration: underline;
      text-underline-offset: 3px;
    }

    .reveal:focus-visible {
      outline: 2px solid var(--stamp);
      outline-offset: 2px;
    }

    .field-error {
      margin: 6px 0 0;
      font-size: 14px;
      line-height: 1.4;
      color: var(--alarm);
    }

    .form-error {
      margin: -4px 0 18px;
      padding: 10px 12px;
      font-size: 15px;
      line-height: 1.4;
      color: var(--alarm);
      background: rgba(163, 38, 31, 0.08);
      border-left: 3px solid var(--alarm);
    }

    /* ---- Stamp button ---- */
    .stamp {
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 10px;
      width: 100%;
      height: 52px;
      margin-top: 4px;
      font: 700 18px var(--serif);
      letter-spacing: 0.02em;
      color: #f6f1e1;
      background: var(--stamp);
      border: 0;
      border-radius: 4px;
      box-shadow: 0 4px 0 var(--stamp-deep);
      cursor: pointer;
      transition:
        transform 0.08s,
        box-shadow 0.08s,
        background-color 0.15s;
    }

    .stamp:hover:not(:disabled) {
      background: #3845a6;
    }

    .stamp:active:not(:disabled) {
      transform: translateY(3px);
      box-shadow: 0 1px 0 var(--stamp-deep);
    }

    .stamp:focus-visible {
      outline: 3px solid var(--brass);
      outline-offset: 3px;
    }

    .stamp:disabled {
      cursor: progress;
      opacity: 0.8;
    }

    .spin {
      width: 16px;
      height: 16px;
      border: 2px solid rgba(246, 241, 225, 0.35);
      border-top-color: #f6f1e1;
      border-radius: 50%;
      animation: turn 0.7s linear infinite;
    }

    .home {
      display: block;
      margin-top: 26px;
      font-size: 15px;
      font-style: italic;
      text-align: center;
      color: var(--ink-soft);
      text-underline-offset: 3px;
    }

    .home:hover {
      color: var(--ink);
    }

    .home:focus-visible {
      outline: 2px solid var(--stamp);
      outline-offset: 3px;
    }

    @keyframes rise {
      from {
        opacity: 0;
        translate: 0 28px;
      }
    }

    @keyframes settle {
      from {
        opacity: 0;
      }
    }

    @keyframes turn {
      to {
        transform: rotate(360deg);
      }
    }

    @media (max-width: 480px) {
      .card {
        padding: 24px 20px 22px;
      }
      h1 {
        font-size: 30px;
      }
    }

    @media (prefers-reduced-motion: reduce) {
      .spine,
      .card {
        animation: none;
      }
      .spin {
        animation-duration: 1.6s;
      }
    }
  `,
})
export class Login {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly fb = inject(FormBuilder);

  readonly returnUrl = input<string>();
  protected readonly shelves = buildShelves();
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

  protected emailError(): string {
    const control = this.form.controls.email;
    if (!control.touched || control.valid) return '';
    return control.hasError('required')
      ? 'Enter your email.'
      : 'Enter a valid email, like name@library.org.';
  }

  protected passwordError(): string {
    const control = this.form.controls.password;
    return control.touched && control.invalid ? 'Enter your password.' : '';
  }

  protected submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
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