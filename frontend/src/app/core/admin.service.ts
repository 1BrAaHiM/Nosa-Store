import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { catchError, throwError } from 'rxjs';

const STORAGE_KEY = 'nosa.adminKey';

/** Keeps the admin key for this browser tab only (cleared when the tab is closed). */
@Injectable({ providedIn: 'root' })
export class AdminService {
  readonly key = signal<string | null>(this.read());

  signIn(key: string): void {
    sessionStorage.setItem(STORAGE_KEY, key);
    this.key.set(key);
  }

  signOut(): void {
    sessionStorage.removeItem(STORAGE_KEY);
    this.key.set(null);
  }

  private read(): string | null {
    try {
      return sessionStorage.getItem(STORAGE_KEY);
    } catch {
      return null;
    }
  }
}

/** Adds X-Admin-Key to API calls while signed in, and signs out if the key is rejected. */
export const adminKeyInterceptor: HttpInterceptorFn = (req, next) => {
  const admin = inject(AdminService);
  const key = admin.key();
  const isApi = req.url.startsWith('/api/');
  const request = key && isApi && !req.headers.has('X-Admin-Key') ? req.clone({ setHeaders: { 'X-Admin-Key': key } }) : req;

  return next(request).pipe(
    catchError((err: unknown) => {
      if (err instanceof HttpErrorResponse && err.status === 401 && key) admin.signOut();
      return throwError(() => err);
    })
  );
};
