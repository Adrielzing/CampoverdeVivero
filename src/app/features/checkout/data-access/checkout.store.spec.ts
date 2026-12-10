import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { CartStore } from '@core/cart/cart.store';
import { API_BASE_URL } from '@core/config/api-config.token';
import { idempotencyInterceptor } from '@core/interceptors/idempotency.interceptor';
import { MyOrdersStore } from '@core/orders/my-orders.store';
import { StoreInfoService } from '@core/store/store-info.service';
import { CheckoutStore, OrderData } from './checkout.store';

const API = 'http://api.test/api/v1';
const ORDERS = `${API}/store/orders`;
const data: OrderData = {
  customerName: 'Ana & Co #1 🌱',
  delivery: 'Delivery',
  sector: 'La Alborada\nmz 2',
};
const placed = {
  data: {
    code: 'CV-1001',
    trackingKey: 'abc123',
    subtotal: 37,
    items: [{ productName: 'Monstera', variantLabel: 'Mediana', unitPrice: 18.5, quantity: 2 }],
  },
};

function setup() {
  TestBed.resetTestingModule();
  TestBed.configureTestingModule({
    providers: [
      provideHttpClient(withInterceptors([idempotencyInterceptor])),
      provideHttpClientTesting(),
      { provide: API_BASE_URL, useValue: API },
    ],
  });
  return {
    store: TestBed.inject(CheckoutStore),
    cart: TestBed.inject(CartStore),
    backend: TestBed.inject(HttpTestingController),
    mine: TestBed.inject(MyOrdersStore),
  };
}

const addMonstera = (cart: CartStore) =>
  cart.add(
    {
      variantId: 'v1',
      productSlug: 'monstera',
      productName: 'Monstera',
      variantLabel: 'Mediana',
      price: 18.5,
      stock: 6,
      imageUrl: null,
    },
    2,
  );

describe('CheckoutStore', () => {
  beforeEach(() => localStorage.clear());

  it('sends once, even if tapped twice', () => {
    const { store, cart, backend } = setup();
    addMonstera(cart);

    store.send(data);
    store.send(data);

    const request = backend.expectOne(ORDERS);
    expect(request.request.body.items).toEqual([
      { variantId: 'v1', quantity: 2, expectedPrice: 18.5 },
    ]);
    expect(store.sending()).toBe(true);
  });

  it('keeps the cart and the same key after losing the connection, even reloading the page', () => {
    const first = setup();
    addMonstera(first.cart);
    first.store.send(data);
    const lost = first.backend.expectOne(ORDERS);
    lost.error(new ProgressEvent('error'));
    expect(first.cart.count()).toBe(2);
    expect(first.store.error()).toContain('conectar');

    const reloaded = setup();
    reloaded.store.send(data);

    const retry = reloaded.backend.expectOne(ORDERS);
    expect(retry.request.headers.get('Idempotency-Key')).toBe(
      lost.request.headers.get('Idempotency-Key'),
    );
  });

  it('empties the cart and remembers the order only after success', () => {
    const { store, cart, backend, mine } = setup();
    addMonstera(cart);

    store.send(data);
    backend.expectOne(ORDERS).flush(placed);
    backend
      .expectOne(`${API}/store/settings`)
      .flush({ data: { whatsAppNumber: '593990000000', address: '', openingHours: '' } });

    expect(cart.lines()).toEqual([]);
    expect(mine.orders()[0]).toMatchObject({ code: 'CV-1001', trackingKey: 'abc123' });
    const url = new URL(store.result()!.whatsAppUrl!);
    expect(url.pathname).toBe('/593990000000');
    const text = url.searchParams.get('text')!;
    expect(text).toContain('CV-1001');
    expect(text).toContain('Ana & Co #1 🌱');
    expect(text).toContain('2 x Monstera (Mediana)');
    expect(text).toContain('/pedido/abc123');
  });

  it('shows what changed, updates the cart and asks to confirm again', () => {
    const { store, cart, backend } = setup();
    addMonstera(cart);

    store.send(data);
    backend.expectOne(ORDERS).flush(
      {
        code: 'Order.PriceChanged',
        message: 'Cambió el precio.',
        errors: ['Monstera (Mediana): ahora cuesta $20.00'],
      },
      { status: 409, statusText: 'x' },
    );
    backend
      .expectOne(`${API}/store/products/monstera`)
      .flush({ data: { variants: [{ id: 'v1', price: 20, stock: 6 }] } });

    expect(store.sending()).toBe(false);
    expect(store.changes().join(' ')).toContain('$20.00');
    expect(cart.lines()[0].price).toBe(20);
    expect(store.result()).toBeNull();
  });

  it('sends the map location and puts a Google Maps link in the message', () => {
    const { store, cart, backend } = setup();
    addMonstera(cart);
    TestBed.inject(StoreInfoService).info.set({
      whatsAppNumber: '593990000000',
      address: '',
      openingHours: '',
    });

    store.send({ ...data, location: { lat: -2.145678, lng: -79.891234 } });
    const request = backend.expectOne(ORDERS);
    expect(request.request.body).toMatchObject({ latitude: -2.145678, longitude: -79.891234 });
    request.flush(placed);

    const text = new URL(store.result()!.whatsAppUrl!).searchParams.get('text')!;
    expect(text).toContain('Ubicación: https://www.google.com/maps?q=-2.145678,-79.891234');
  });

  it('does not send a location when picking up at the nursery', () => {
    const { store, cart, backend } = setup();
    addMonstera(cart);

    store.send({ ...data, delivery: 'Pickup', location: { lat: -2.1, lng: -79.9 } });

    expect(backend.expectOne(ORDERS).request.body).toMatchObject({
      latitude: null,
      longitude: null,
    });
  });

  it('works without a WhatsApp number configured', () => {
    const { store, cart, backend } = setup();
    addMonstera(cart);
    TestBed.inject(StoreInfoService).info.set({
      whatsAppNumber: '',
      address: '',
      openingHours: '',
    });

    store.send(data);
    backend.expectOne(ORDERS).flush(placed);

    expect(store.result()).toMatchObject({ code: 'CV-1001', whatsAppUrl: null });
  });

  it('keeps what is needed to resend the message and order again', () => {
    const { store, cart, backend, mine } = setup();
    addMonstera(cart);
    TestBed.inject(StoreInfoService).info.set({
      whatsAppNumber: '593990000000',
      address: '',
      openingHours: '',
    });

    store.send(data);
    backend.expectOne(ORDERS).flush(placed);

    const saved = mine.orders()[0];
    expect(saved.message).toBe(new URL(store.result()!.whatsAppUrl!).searchParams.get('text'));
    expect(saved.lines).toEqual([expect.objectContaining({ variantId: 'v1', quantity: 2 })]);
  });
});
