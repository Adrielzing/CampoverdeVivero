import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { CartStore } from '@core/cart/cart.store';
import { API_BASE_URL } from '@core/config/api-config.token';
import { ProductPage } from './product-page';

const API = 'http://api.test/api/v1';
const monstera = {
  name: 'Monstera',
  slug: 'monstera',
  description: 'Hojas grandes.',
  categoryName: 'Interior',
  light: 'Medium',
  watering: 'Low',
  images: [],
  variants: [
    { id: 'v0', label: 'Chica', potDiameterCm: 10, price: 5, stock: 0 },
    { id: 'v1', label: 'Mediana', potDiameterCm: 21, price: 18.5, stock: 2 },
  ],
};

describe('ProductPage', () => {
  let fixture: ComponentFixture<ProductPage>;
  let page: HTMLElement;
  let backend: HttpTestingController;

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
    backend = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(ProductPage);
    fixture.componentRef.setInput('slug', 'monstera');
    fixture.detectChanges();
    page = fixture.nativeElement;
  });

  const button = (label: string) =>
    [...page.querySelectorAll('button')].find((b) => b.textContent!.trim().startsWith(label))!;

  it('shows the sold out size without letting pick it, and never adds more than the stock', async () => {
    backend.expectOne(`${API}/store/products/monstera`).flush({ data: monstera });
    await fixture.whenStable();

    expect(button('Chica').disabled).toBe(true);
    expect(page.textContent).toContain('$18.50');
    for (let i = 0; i < 5; i++)
      page.querySelector<HTMLButtonElement>('[aria-label="Más"]')!.click();
    button('Agregar al carrito').click();
    await fixture.whenStable();

    const cart = TestBed.inject(CartStore);
    expect(cart.lines()[0]).toMatchObject({ variantId: 'v1', quantity: 2, price: 18.5 });
  });

  it('says so when the plant does not exist', async () => {
    backend
      .expectOne(`${API}/store/products/monstera`)
      .flush(null, { status: 404, statusText: 'Not Found' });
    await fixture.whenStable();

    expect(page.textContent).toContain('no está disponible');
  });
});
