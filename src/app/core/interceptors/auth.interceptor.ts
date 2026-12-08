import { HttpErrorResponse, HttpInterceptorFn, HttpRequest } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, switchMap, throwError } from 'rxjs';
import { API_BASE_URL } from '../config/api-config.token';
import { AuthService } from '../services/auth.service';

/** Estas rutas no se reintentan: su 401 es la respuesta, no un token vencido. */
const NO_RETRY = ['/auth/login', '/auth/refresh', '/auth/logout'];

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const baseUrl = inject(API_BASE_URL);
  if (!req.url.startsWith(`${baseUrl}/`)) {
    return next(req);
  }

  const auth = inject(AuthService);
  const router = inject(Router);
  const authorize = (request: HttpRequest<unknown>) => {
    const token = auth.token();
    return token ? request.clone({ setHeaders: { Authorization: `Bearer ${token}` } }) : request;
  };
  const path = req.url.slice(baseUrl.length);

  return next(authorize(req)).pipe(
    catchError((error: HttpErrorResponse) => {
      if (error.status === 403 && error.error?.code === 'Auth.PasswordChangeRequired') {
        router.navigate(['/change-password']);
      }
      if (error.status !== 401 || NO_RETRY.includes(path) || !auth.token()) {
        return throwError(() => error);
      }
      return auth.refresh().pipe(
        catchError((refreshError: unknown) => {
          if (!auth.user()) router.navigate(['/login']);
          return throwError(() => refreshError);
        }),
        switchMap(() => next(authorize(req))),
      );
    }),
  );
};
