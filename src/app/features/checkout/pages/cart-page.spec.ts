import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { CartStore } from '@core/cart/cart.store';
import { API_BASE_URL } from '@core/config/api-config.token';
import { CartPage } from './cart-page';

const API = 'http://api.test/api/v1';

describe('CartPage', () => {
  it('removes the field notice as soon as the person writes', async () => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: API_BASE_URL, useValue: API },
      ],
    });
    TestBed.inject(CartStore).add(
      {
        variantId: 'v1',
        productSlug: 'potus',
        productName: 'Potus',
        variantLabel: 'Chica',
        price: 6,
        stock: 3,
        imageUrl: null,
      },
      1,
    );
    const fixture = TestBed.createComponent(CartPage);
    const page: HTMLElement = fixture.nativeElement;
    TestBed.inject(HttpTestingController)
      .expectOne(`${API}/store/products/potus`)
      .flush({ data: { variants: [{ id: 'v1', price: 6, stock: 3 }] } });
    await fixture.whenStable();

    page.querySelector('form')!.dispatchEvent(new Event('submit'));
    await fixture.whenStable();
    expect(page.textContent).toContain('Escribe tu nombre.');

    const name = page.querySelector<HTMLInputElement>('input[name="name"]')!;
    name.value = 'Ana';
    name.dispatchEvent(new Event('input'));
    await fixture.whenStable();

    expect(page.textContent).not.toContain('Escribe tu nombre.');
  });
});
