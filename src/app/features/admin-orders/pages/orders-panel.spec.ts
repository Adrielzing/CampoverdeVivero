import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { API_BASE_URL } from '@core/config/api-config.token';
import { homeFor } from '@core/constants/roles';
import { idempotencyInterceptor } from '@core/interceptors/idempotency.interceptor';
import { AdminLayout } from '@core/layout/admin-layout/admin-layout';
import { AuthService } from '@core/services/auth.service';
import { OrderPage } from './order-page';
import { SalePage } from './sale-page';

const API = 'http://api.test/api/v1';
const ORDER = `${API}/admin/orders/o1`;
const order = (status: string) => ({
  data: {
    id: 'o1',
    code: 'CV-1001',
    source: 'Web',
    status,
    customerName: 'Ana',
    phone: null,
    delivery: 'Delivery',
    sector: 'Alborada',
    subtotal: 37,
    shippingCost: null,
    total: 37,
    trackingKey: 'abc123',
    createdAt: '2026-12-08T10:00:00Z',
    items: [{ productName: 'Monstera', variantLabel: 'Mediana', unitPrice: 18.5, quantity: 2 }],
    history: [{ status: 'New', at: '2026-12-08T10:00:00Z', userName: null }],
  },
});

let roles: string[] = ['Sales'];

function configure(): HttpTestingController {
  TestBed.resetTestingModule();
  TestBed.configureTestingModule({
    providers: [
      provideRouter([]),
      provideHttpClient(withInterceptors([idempotencyInterceptor])),
      provideHttpClientTesting(),
      { provide: API_BASE_URL, useValue: API },
      {
        provide: AuthService,
        useValue: { user: () => ({ fullName: 'Ventas', roles }) },
      },
    ],
  });
  return TestBed.inject(HttpTestingController);
}

const button = (page: HTMLElement, label: string) =>
  [...page.querySelectorAll('button')].find(
    (b) => (b.getAttribute('aria-label') ?? b.textContent!.trim()) === label,
  );

describe('order panel', () => {
  beforeEach(() => localStorage.clear());

  async function open(status: string) {
    const backend = configure();
    const fixture: ComponentFixture<OrderPage> = TestBed.createComponent(OrderPage);
    fixture.componentRef.setInput('id', 'o1');
    fixture.detectChanges();
    backend.expectOne(ORDER).flush(order(status));
    await fixture.whenStable();
    return { backend, fixture, page: fixture.nativeElement as HTMLElement };
  }

  it.each([
    ['New', ['Confirmar', 'Cancelar pedido']],
    ['Confirmed', ['Marcar pagado', 'Cancelar pedido']],
    ['Paid', ['Marcar entregado', 'Cancelar pedido']],
    ['Delivered', []],
    ['Cancelled', []],
  ])('offers only the actions that fit a %s order', async (status, expected) => {
    const { page } = await open(status);

    const actions = ['Confirmar', 'Marcar pagado', 'Marcar entregado', 'Cancelar pedido'];
    expect(actions.filter((label) => button(page, label))).toEqual(expected);
  });

  it('sends a confirmation once, with its idempotency key', async () => {
    const { backend, fixture, page } = await open('New');

    button(page, 'Confirmar')!.click();
    button(page, 'Confirmar')!.click();

    const request = backend.expectOne(`${ORDER}/confirm`);
    expect(request.request.headers.get('Idempotency-Key')).toBeTruthy();
    request.flush(order('Confirmed'));
    await fixture.whenStable();
    expect(button(page, 'Marcar pagado')).toBeTruthy();
  });

  it('shows why the server refused and keeps the order', async () => {
    const { backend, fixture, page } = await open('New');

    button(page, 'Confirmar')!.click();
    backend.expectOne(`${ORDER}/confirm`).flush(
      {
        code: 'Order.OutOfStock',
        message: 'No hay suficiente stock.',
        errors: ['Monstera: quedan 1'],
      },
      { status: 409, statusText: 'x' },
    );
    backend.expectOne(ORDER).flush(order('New'));
    await fixture.whenStable();

    expect(page.textContent).toContain('Monstera: quedan 1');
  });

  it('shows the shipping line between subtotal and total', async () => {
    const { page } = await open('New');

    expect(page.textContent).toContain('Envío');
    expect(page.textContent).toContain('Por confirmar');
  });

  it('does not cancel a new order without asking', async () => {
    const asked = vi.spyOn(window, 'confirm').mockReturnValue(false);
    const { backend, page } = await open('New');

    button(page, 'Cancelar pedido')!.click();

    expect(asked).toHaveBeenCalled();
    backend.expectNone(`${ORDER}/cancel`);
    asked.mockRestore();
  });

  it('opens the receipt from the panel', async () => {
    const { page } = await open('Paid');

    expect(page.querySelector('a[href="/pedido/abc123"]')?.textContent).toContain('comprobante');
  });

  it('never registers a sale twice when the answer is lost, even reloading', async () => {
    async function openSale() {
      const backend = configure();
      const fixture = TestBed.createComponent(SalePage);
      fixture.detectChanges();
      backend
        .expectOne((r) => r.url === `${API}/store/products`)
        .flush({ data: { items: [{ name: 'Potus', slug: 'potus', inStock: true }] } });
      await fixture.whenStable();
      return { backend, fixture, page: fixture.nativeElement as HTMLElement };
    }
    const first = await openSale();
    button(first.page, 'Potus')!.click();
    first.backend.expectOne(`${API}/store/products/potus`).flush({
      data: { name: 'Potus', variants: [{ id: 'v9', label: 'Chica', price: 6, stock: 3 }] },
    });
    await first.fixture.whenStable();
    button(first.page, 'Agregar Chica')!.click();
    first.page.querySelector<HTMLInputElement>('input[name="customer"]')!.value = 'Luis';
    await first.fixture.whenStable();
    button(first.page, 'Registrar venta')!.click();
    const lost = first.backend.expectOne(`${API}/admin/orders/in-store`);
    lost.error(new ProgressEvent('error'));

    const reloaded = await openSale();

    expect(reloaded.page.textContent).toContain('1 × Potus (Chica)');
    expect(button(reloaded.page, 'Quitar Potus')).toBeUndefined();
    expect(reloaded.page.querySelector<HTMLInputElement>('input[name="customer"]')!.readOnly).toBe(
      true,
    );
    button(reloaded.page, 'Reintentar registro')!.click();
    const retry = reloaded.backend.expectOne(`${API}/admin/orders/in-store`);
    expect(retry.request.body).toEqual(lost.request.body);
    expect(retry.request.headers.get('Idempotency-Key')).toBe(
      lost.request.headers.get('Idempotency-Key'),
    );
    retry.flush({ message: 'No hay stock.' }, { status: 409, statusText: 'x' });
    await reloaded.fixture.whenStable();
    // El servidor ya respondió: la venta se puede volver a editar.
    expect(button(reloaded.page, 'Quitar Potus')).toBeDefined();
  });

  it('copies the tracking link', async () => {
    const copied: string[] = [];
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText: (text: string) => Promise.resolve(void copied.push(text)) },
    });
    const { page } = await open('New');

    button(page, 'Copiar enlace de seguimiento')!.click();

    expect(copied[0]).toContain('/pedido/abc123');
  });

  it('registers a sale at the nursery from the plants on sale', async () => {
    const backend = configure();
    const fixture = TestBed.createComponent(SalePage);
    const page: HTMLElement = fixture.nativeElement;
    fixture.detectChanges();
    backend
      .expectOne((r) => r.url === `${API}/store/products`)
      .flush({ data: { items: [{ name: 'Potus', slug: 'potus', minPrice: 6, inStock: true }] } });
    await fixture.whenStable();

    button(page, 'Potus')!.click();
    backend.expectOne(`${API}/store/products/potus`).flush({
      data: { name: 'Potus', variants: [{ id: 'v9', label: 'Chica', price: 6, stock: 1 }] },
    });
    await fixture.whenStable();
    button(page, 'Agregar Chica')!.click();
    button(page, 'Agregar Chica')!.click();
    await fixture.whenStable();
    button(page, 'Registrar venta')!.click();

    const request = backend.expectOne(`${API}/admin/orders/in-store`);
    expect(request.request.body).toEqual({
      items: [{ variantId: 'v9', quantity: 1 }],
      customerName: null,
    });
    expect(request.request.headers.get('Idempotency-Key')).toBeTruthy();
  });

  it('shows sales staff only what they manage and sends them to the orders', () => {
    configure();
    roles = ['Sales'];
    const fixture = TestBed.createComponent(AdminLayout);
    fixture.detectChanges();
    const text = fixture.nativeElement.textContent as string;

    expect(text).toContain('Pedidos');
    expect(text).toContain('Venta en local');
    expect(text).not.toContain('Plantas');
    expect(text).not.toContain('Usuarios');
    expect(homeFor(['Sales'])).toBe('/admin/orders');
    expect(homeFor(['CatalogEditor'])).toBe('/admin');
    expect(homeFor(['Customer'])).toBe('/');
  });
});
