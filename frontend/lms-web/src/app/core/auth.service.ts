import { HttpClient } from '@angular/common/http';
import { computed, inject, Injectable, signal } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, finalize, map, Observable, of, shareReplay, tap, throwError } from 'rxjs';
import { API_URL } from './config';
import { LoginRequest, LoginResponse, RefreshTokenResponse, UserDto } from './models';

interface Session {
  accessToken: string;
  refreshToken: string;
  user: UserDto;
}

const STORAGE_KEY = 'lms.session';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);

  private readonly session = signal<Session | null>(this.load());
  private refreshInFlight$: Observable<string> | null = null;

  readonly user = computed(() => this.session()?.user ?? null);
  readonly isLoggedIn = computed(() => this.session() !== null);
  readonly isAdmin = computed(() => this.user()?.roles?.includes('Admin') ?? false);
  /** This portal is for library staff only (the API enforces the same rule). */
  readonly isStaff = computed(() => {
    const roles = this.user()?.roles ?? [];
    return roles.includes('Admin') || roles.includes('Librarian');
  });

  accessToken(): string | null {
    return this.session()?.accessToken ?? null;
  }

  refreshToken(): string | null {
    return this.session()?.refreshToken ?? null;
  }

  login(request: LoginRequest): Observable<LoginResponse> {
    return this.http.post<LoginResponse>(`${API_URL}/Auth/login`, request).pipe(
      tap((res) => this.save({ accessToken: res.accessToken, refreshToken: res.refreshToken, user: res.user })),
    );
  }

  /** Gets a new access token. Parallel callers share one request. */
  refresh(): Observable<string> {
    const current = this.session();
    if (!current) return throwError(() => new Error('Not signed in'));
    if (!this.refreshInFlight$) {
      this.refreshInFlight$ = this.http
        .post<RefreshTokenResponse>(`${API_URL}/Auth/refresh-token`, { refreshToken: current.refreshToken })
        .pipe(
          tap((res) => this.save({ ...current, accessToken: res.accessToken, refreshToken: res.refreshToken })),
          map((res) => res.accessToken),
          finalize(() => (this.refreshInFlight$ = null)),
          shareReplay(1),
        );
    }
    return this.refreshInFlight$;
  }

  logout(redirect = true): void {
    const token = this.refreshToken();
    if (token && this.isLoggedIn()) {
      // Best effort: tell the server to revoke the refresh token.
      this.http.post(`${API_URL}/Auth/logout`, { refreshToken: token }).pipe(catchError(() => of(null))).subscribe();
    }
    this.clear();
    if (redirect) void this.router.navigate(['/login']);
  }

  private save(session: Session): void {
    this.session.set(session);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(session));
    } catch {
      /* storage can be unavailable (private mode); the session then lives only in memory */
    }
  }

  private clear(): void {
    this.session.set(null);
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      /* ignore */
    }
  }

  private load(): Session | null {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? (JSON.parse(raw) as Session) : null;
    } catch {
      return null;
    }
  }
}
