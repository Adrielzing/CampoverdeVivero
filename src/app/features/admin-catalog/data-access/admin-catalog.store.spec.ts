import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { API_BASE_URL } from '@core/config/api-config.token';
import { idempotencyInterceptor } from '@core/interceptors/idempotency.interceptor';
import { AdminCatalogStore } from './admin-catalog.store';

const API = 'http://api.test/api/v1';
const MOVES = `${API}/admin/variants/v1/stock-movements`;
const intake = { quantity: 20, reason: 'Intake', note: null } as const;
const status = (code: number) => ({ status: code, statusText: 'x' });

describe('AdminCatalogStore', () => {
  let store: AdminCatalogStore;
  let backend: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([idempotencyInterceptor])),
        provideHttpClientTesting(),
        { provide: API_BASE_URL, useValue: API },
      ],
    });
    store = TestBed.inject(AdminCatalogStore);
    backend = TestBed.inject(HttpTestingController);
  });

  const send = (
    body: { quantity: number; reason: 'Intake' | 'Adjustment'; note: string | null } = intake,
  ) => {
    store.moveStock('v1', body);
    return backend.expectOne((r) => r.url === MOVES && r.method === 'POST');
  };
  const key = (request: ReturnType<typeof send>) => request.request.headers.get('Idempotency-Key');

  it('ignores a second save while the first is in flight', () => {
    send();

    store.moveStock('v1', intake);

    backend.expectNone(MOVES);
    expect(store.saving()).toBe(true);
  });

  it('reuses the key when an intake is retried after a network error or a 500', () => {
    const first = send();
    first.error(new ProgressEvent('error'));
    const second = send();
    second.flush(null, status(500));
    const third = send();

    expect(key(first)).toBeTruthy();
    expect(key(second)).toBe(key(first));
    expect(key(third)).toBe(key(first));
  });

  it('keeps the key while the server is still processing it', () => {
    const first = send();
    first.flush({ code: 'Idempotency.InProgress' }, status(409));

    expect(key(send())).toBe(key(first));
  });

  it('releases the key after success or a 4xx', () => {
    const first = send();
    first.flush({ data: { variantId: 'v1', stock: 20 } });
    const second = send();
    second.flush({ code: 'Stock.Insufficient', message: 'No hay stock suficiente.' }, status(409));
    const third = send();

    expect(key(second)).not.toBe(key(first));
    expect(key(third)).not.toBe(key(second));
  });

  it('uses another key when the data changes', () => {
    const first = send();
    first.error(new ProgressEvent('error'));

    expect(key(send({ ...intake, quantity: 5 }))).not.toBe(key(first));
  });

  it('places the server message on the field it belongs to', () => {
    send().flush({ code: 'Stock.Insufficient', message: 'No hay stock suficiente.' }, status(409));

    expect(store.errorFor('stock:v1')).toEqual({
      field: 'quantity',
      message: 'No hay stock suficiente.',
    });
    expect(store.errorFor('stock:v2')).toBeNull();
    expect(store.saving()).toBe(false);
  });

  it('rejects a file over 3 MB before uploading', () => {
    const file = new File([new Uint8Array(3 * 1024 * 1024 + 1)], 'grande.png', {
      type: 'image/png',
    });

    store.uploadImage('p1', file, '');

    backend.expectNone(`${API}/admin/products/p1/images`);
    expect(store.errorFor('images')?.message).toContain('3 MB');
  });

  it('turns image paths into URLs of the API', () => {
    expect(store.mediaUrl('/files/a.png')).toBe('http://api.test/files/a.png');
  });
});
