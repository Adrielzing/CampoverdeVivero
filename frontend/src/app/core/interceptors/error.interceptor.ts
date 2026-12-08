import { HttpContextToken, HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, throwError } from 'rxjs';
import { NotificationService } from '../services/notification.service';

/** Skips the global error toast for this request: the caller shows the failure itself. */
export const SKIP_ERROR_NOTIFICATION = new HttpContextToken<boolean>(() => false);

export const errorInterceptor: HttpInterceptorFn = (req, next) => {
  const notificationService = inject(NotificationService);

  return next(req).pipe(
    catchError((error: HttpErrorResponse) => {
      if (
        error.status === 401 ||
        error.status === 403 ||
        req.context.get(SKIP_ERROR_NOTIFICATION)
      ) {
        return throwError(() => error);
      }

      let userMessage = 'Ocurrió un error de red inesperado.';

      if (error.status === 0) {
        userMessage = 'No pudimos conectar con el servidor. Revisa tu conexión a internet.';
      } else if (error.status === 404) {
        userMessage = 'No encontramos lo que buscabas.';
      } else if (error.status >= 500) {
        userMessage = 'Ocurrió un error en el servidor. Intenta de nuevo más tarde.';
      } else if (error.error?.message) {
        userMessage = error.error.message;
      }

      notificationService.showError(userMessage);

      return throwError(() => error);
    }),
  );
};
