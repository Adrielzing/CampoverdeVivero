import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { CartStore } from '@core/cart/cart.store';
import { API_BASE_URL } from '@core/config/api-config.token';
import { MyOrdersStore } from '@core/orders/my-orders.store';
import { StoreInfoService } from '@core/store/store-info.service';
import { MyOrdersPage } from './my-orders-page';
import { TrackingPage } from './tracking-page';

const API = 'http://api.test/api/v1';

describe('customer order pages', () => {
  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: API_BASE_URL, useValue: API },
      ],
    });
  });

  it('lists the orders saved in this browser with their tracking link', async () => {
    TestBed.inject(MyOrdersStore).remember({
      code: 'CV-1002',
      trackingKey: 'k2',
      total: 12,
      createdAt: '2026-12-08T10:00:00Z',
    });
    const fixture = TestBed.createComponent(MyOrdersPage);
    await fixture.whenStable();

    expect(fixture.nativeElement.textContent).toContain('CV-1002');
    expect(fixture.nativeElement.querySelector('a[href="/pedido/k2"]')).toBeTruthy();
  });

  it('lets resend the WhatsApp message and order the same again', async () => {
    const line = {
      variantId: 'v1',
      productSlug: 'potus',
      productName: 'Potus',
      variantLabel: 'Chica',
      price: 6,
      stock: 5,
      imageUrl: null,
      quantity: 2,
    };
    TestBed.inject(MyOrdersStore).remember({
      code: 'CV-1003',
      trackingKey: 'k3',
      total: 12,
      createdAt: '2026-12-08T10:00:00Z',
      message: 'Hola & adiós #1',
      lines: [line],
    });
    TestBed.inject(StoreInfoService).info.set({
      whatsAppNumber: '593990000000',
      address: '',
      openingHours: '',
    });
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    const fixture = TestBed.createComponent(MyOrdersPage);
    await fixture.whenStable();
    const page: HTMLElement = fixture.nativeElement;

    const resend = page.querySelector<HTMLAnchorElement>('a[href^="https://wa.me/"]')!;
    expect(new URL(resend.href).searchParams.get('text')).toBe('Hola & adiós #1');
    [...page.querySelectorAll('button')]
      .find((b) => b.textContent!.includes('Pedir de nuevo'))!
      .click();

    expect(TestBed.inject(CartStore).lines()).toEqual([line]);
    expect(navigate).toHaveBeenCalledWith(['/cart']);
  });

  it('shows status, total with shipping and that the receipt is not an invoice', async () => {
    const fixture = TestBed.createComponent(TrackingPage);
    fixture.componentRef.setInput('key', 'k2');
    fixture.detectChanges();
    TestBed.inject(HttpTestingController)
      .expectOne(`${API}/store/orders/k2`)
      .flush({
        data: {
          code: 'CV-1002',
          status: 'Confirmed',
          createdAt: '2026-12-08T10:00:00Z',
          delivery: 'Delivery',
          subtotal: 12,
          shippingCost: 2.5,
          total: 14.5,
          items: [{ productName: 'Potus', variantLabel: 'Mediana', unitPrice: 6, quantity: 2 }],
          history: [
            { status: 'New', at: '2026-12-08T10:00:00Z' },
            { status: 'Confirmed', at: '2026-12-08T11:00:00Z' },
          ],
        },
      });
    await fixture.whenStable();

    const text = fixture.nativeElement.textContent as string;
    expect(text).toContain('Confirmado');
    expect(text).toContain('$14.50');
    expect(text).toContain('no es una factura');
  });
});
