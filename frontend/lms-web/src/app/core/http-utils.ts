import { HttpErrorResponse, HttpParams } from '@angular/common/http';

/** Builds query params and silently skips null / undefined / empty values. */
export function toParams(values: Record<string, string | number | boolean | null | undefined>): HttpParams {
  let params = new HttpParams();
  for (const [key, value] of Object.entries(values)) {
    if (value === null || value === undefined || value === '') continue;
    params = params.set(key, String(value));
  }
  return params;
}

/** Turns whatever the API (or the network) sent back into one readable sentence. */
export function errorMessage(err: unknown): string {
  if (err instanceof HttpErrorResponse) {
    if (err.status === 0) return 'Cannot reach the server. Is the API running on localhost:5000?';
    const body = err.error as { message?: string; details?: string; title?: string; errors?: Record<string, string[]> } | null;
    if (body?.errors) {
      return Object.values(body.errors).flat().join(' ');
    }
    if (body?.details && body?.message) return `${body.message}: ${body.details}`;
    if (body?.message) return body.message;
    if (body?.title) return body.title;
    if (err.status === 403) return 'You do not have permission to do that.';
    if (err.status === 401) return 'Your session has expired. Please sign in again.';
    return `Request failed (${err.status}).`;
  }
  if (err instanceof Error) return err.message;
  return 'Something went wrong.';
}
