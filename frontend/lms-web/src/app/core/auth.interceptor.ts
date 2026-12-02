import { HttpErrorResponse, HttpInterceptorFn, HttpRequest } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, switchMap, throwError } from 'rxjs';
import { AuthService } from './auth.service';
import { API_URL } from './config';

const withToken = (req: HttpRequest<unknown>, token: string) =>
  req.clone({ setHeaders: { Authorization: `Bearer ${token}` } });

/** Adds the JWT to API calls and, on a 401, refreshes the token once and retries. */
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(AuthService);
  const isApiCall = req.url.startsWith(API_URL);
  const isAuthCall = req.url.includes('/Auth/login') || req.url.includes('/Auth/refresh-token');

  if (!isApiCall) return next(req);

  const token = auth.accessToken();
  const outgoing = token && !isAuthCall ? withToken(req, token) : req;

  return next(outgoing).pipe(
    catchError((err: unknown) => {
      if (!(err instanceof HttpErrorResponse) || err.status !== 401 || isAuthCall) {
        return throwError(() => err);
      }
      if (!auth.refreshToken()) {
        auth.logout();
        return throwError(() => err);
      }
      return auth.refresh().pipe(
        switchMap((newToken) => next(withToken(req, newToken))),
        catchError((refreshErr: unknown) => {
          auth.logout();
          return throwError(() => refreshErr);
        }),
      );
    }),
  );
};
