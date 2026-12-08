import { HttpClient, HttpContext, HttpErrorResponse } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { Observable, catchError, finalize, map, of, shareReplay, tap, throwError } from 'rxjs';
import { API_BASE_URL } from '../config/api-config.token';
import { AppRole } from '../constants/roles';
import { SKIP_ERROR_NOTIFICATION } from '../interceptors/error.interceptor';
import { ApiResponse } from '../models/api-response.model';
import { CurrentUser, Session } from '../models/auth.model';

/** Solo recuerda que hubo una sesión, para no pedir /auth/refresh a cada visitante anónimo. */
const SESSION_HINT = 'cv_session';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = inject(API_BASE_URL);

  private readonly currentUser = signal<CurrentUser | null>(null);
  /** El token de acceso vive solo en memoria; la sesión larga es una cookie HttpOnly. */
  private accessToken: string | null = null;
  private refreshInFlight: Observable<void> | null = null;

  readonly user = this.currentUser.asReadonly();

  token(): string | null {
    return this.accessToken;
  }

  hasAnyRole(roles: readonly AppRole[]): boolean {
    return !!this.currentUser()?.roles.some((role) => roles.includes(role));
  }

  login(email: string, password: string): Observable<void> {
    return this.session('login', { email, password });
  }

  changePassword(currentPassword: string | null, newPassword: string): Observable<void> {
    return this.session('change-password', { currentPassword, newPassword });
  }

  /** Las llamadas simultáneas comparten una sola petición: el token de renovación es de un solo uso. */
  refresh(): Observable<void> {
    this.refreshInFlight ??= this.session('refresh', {}).pipe(
      catchError((error: unknown) => {
        // Sin conexión o con el servidor caído la sesión puede seguir viva.
        if (error instanceof HttpErrorResponse && (error.status === 401 || error.status === 403)) {
          this.clear();
        }
        return throwError(() => error);
      }),
      finalize(() => (this.refreshInFlight = null)),
      shareReplay({ bufferSize: 1, refCount: false }),
    );
    return this.refreshInFlight;
  }

  /** Al arrancar la aplicación. Nunca falla: sin sesión, los guards llevan al login. */
  restore(): Observable<void> {
    return hint((storage) => storage.getItem(SESSION_HINT) !== null, false)
      ? this.refresh().pipe(catchError(() => of(undefined)))
      : of(undefined);
  }

  logout(): Observable<void> {
    const request = this.http.post(`${this.baseUrl}/auth/logout`, {}, this.options()).pipe(
      map(() => undefined),
      catchError(() => of(undefined)),
    );
    this.clear();
    return request;
  }

  private session(action: string, body: object): Observable<void> {
    return this.http
      .post<ApiResponse<Session>>(`${this.baseUrl}/auth/${action}`, body, this.options())
      .pipe(
        tap((response) => this.store(response.data!)),
        map(() => undefined),
      );
  }

  private options() {
    return {
      withCredentials: true,
      context: new HttpContext().set(SKIP_ERROR_NOTIFICATION, true),
    };
  }

  private store(session: Session): void {
    this.accessToken = session.accessToken;
    this.currentUser.set(session.user);
    hint((storage) => storage.setItem(SESSION_HINT, '1'), undefined);
  }

  private clear(): void {
    this.accessToken = null;
    this.currentUser.set(null);
    hint((storage) => storage.removeItem(SESSION_HINT), undefined);
  }
}

/** El navegador puede bloquear el almacenamiento; la tienda debe abrir igual. */
function hint<T>(use: (storage: Storage) => T, fallback: T): T {
  try {
    return use(localStorage);
  } catch {
    return fallback;
  }
}
