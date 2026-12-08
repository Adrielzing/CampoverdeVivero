import { HttpErrorResponse } from '@angular/common/http';

export interface ApiError {
  /** 0 cuando no hubo respuesta. */
  status: number;
  code: string | null;
  message: string;
}

export function toApiError(error: unknown): ApiError {
  if (!(error instanceof HttpErrorResponse) || error.status === 0) {
    return {
      status: 0,
      code: null,
      message: 'No pudimos conectar. Revisa tu conexión e inténtalo de nuevo.',
    };
  }
  return {
    status: error.status,
    code: error.error?.code ?? null,
    message:
      error.status < 500 && error.error?.message
        ? error.error.message
        : 'No pudimos completar la operación. Inténtalo de nuevo.',
  };
}

/**
 * ¿El servidor ya decidió? Si no (sin respuesta, 5xx, sesión vencida, límite o petición en curso),
 * hay que reintentar con la misma clave de idempotencia para no duplicar.
 */
export function isFinalFailure({ status, code }: ApiError): boolean {
  return (
    status >= 400 &&
    status < 500 &&
    ![401, 408, 429].includes(status) &&
    code !== 'Idempotency.InProgress'
  );
}
