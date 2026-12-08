import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { API_BASE_URL } from '../config/api-config.token';
import { AuthService } from '../services/auth.service';
import { authInterceptor } from './auth.interceptor';
import { idempotencyInterceptor, withIdempotencyKey } from './idempotency.interceptor';

const API = 'http://api.test/api/v1';
const session = (accessToken: string) => ({
  success: true,
  data: {
    accessToken,
    expiresAt: '2030-01-01T00:00:00Z',
    user: {
      id: '1',
      email: 'a@b.test',
      fullName: 'Ana',
      roles: ['Admin'],
      mustChangePassword: false,
    },
  },
});
const unauthorized = { status: 401, statusText: 'Unauthorized' };

describe('session interceptors', () => {
  let http: HttpClient;
  let backend: HttpTestingController;
  let auth: AuthService;
  let navigate: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        provideHttpClient(withInterceptors([authInterceptor, idempotencyInterceptor])),
        provideHttpClientTesting(),
        { provide: API_BASE_URL, useValue: API },
      ],
    });
    http = TestBed.inject(HttpClient);
    backend = TestBed.inject(HttpTestingController);
    auth = TestBed.inject(AuthService);
    navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    auth.login('a@b.test', 'clave').subscribe();
    backend.expectOne(`${API}/auth/login`).flush(session('old'));
  });

  afterEach(() => backend.verify());

  it('adds Idempotency-Key only when the context has one', () => {
    http.post(`${API}/a`, {}).subscribe();
    http.post(`${API}/b`, {}, { context: withIdempotencyKey('k-1') }).subscribe();

    expect(backend.expectOne(`${API}/a`).request.headers.has('Idempotency-Key')).toBe(false);
    expect(backend.expectOne(`${API}/b`).request.headers.get('Idempotency-Key')).toBe('k-1');
  });

  it('refreshes once when several requests get 401 at the same time', () => {
    const results: unknown[] = [];
    http.get(`${API}/a`).subscribe((r) => results.push(r));
    http.get(`${API}/b`).subscribe((r) => results.push(r));
    backend.expectOne(`${API}/a`).flush(null, unauthorized);
    backend.expectOne(`${API}/b`).flush(null, unauthorized);

    const refresh = backend.expectOne(`${API}/auth/refresh`);
    expect(refresh.request.withCredentials).toBe(true);
    refresh.flush(session('new'));

    for (const url of [`${API}/a`, `${API}/b`]) {
      const retry = backend.expectOne(url);
      expect(retry.request.headers.get('Authorization')).toBe('Bearer new');
      retry.flush({ ok: url });
    }
    expect(results).toHaveLength(2);
  });

  it('keeps the idempotency key when it retries after refreshing', () => {
    http.post(`${API}/a`, {}, { context: withIdempotencyKey('k-1') }).subscribe();
    backend.expectOne(`${API}/a`).flush(null, unauthorized);
    backend.expectOne(`${API}/auth/refresh`).flush(session('new'));

    expect(backend.expectOne(`${API}/a`).request.headers.get('Idempotency-Key')).toBe('k-1');
  });

  it('logs out when the refresh fails', () => {
    let failed = false;
    http.get(`${API}/a`).subscribe({ error: () => (failed = true) });
    backend.expectOne(`${API}/a`).flush(null, unauthorized);
    backend.expectOne(`${API}/auth/refresh`).flush(null, unauthorized);

    expect(failed).toBe(true);
    expect(auth.user()).toBeNull();
    expect(navigate).toHaveBeenCalledWith(['/login']);
  });

  it('keeps the session when the refresh fails because of the network', () => {
    http.get(`${API}/a`).subscribe({ error: () => undefined });
    backend.expectOne(`${API}/a`).flush(null, unauthorized);
    backend.expectOne(`${API}/auth/refresh`).error(new ProgressEvent('error'));

    expect(auth.user()).not.toBeNull();
  });

  it('does not send the token to other origins', () => {
    http.get('https://other.test/data').subscribe();
    http.get(`${API}.evil.test/data`).subscribe();

    for (const url of ['https://other.test/data', `${API}.evil.test/data`]) {
      expect(backend.expectOne(url).request.headers.has('Authorization')).toBe(false);
    }
  });
});
