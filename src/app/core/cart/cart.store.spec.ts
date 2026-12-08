import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { API_BASE_URL } from '../config/api-config.token';
import { CartStore, NewCartLine } from './cart.store';

const API = 'http://api.test/api/v1';
const monstera: NewCartLine = {
  variantId: 'v1',
  productSlug: 'monstera',
  productName: 'Monstera',
  variantLabel: 'Mediana',
  price: 18.5,
  stock: 6,
  imageUrl: null,
};

function setup(): { cart: CartStore; backend: HttpTestingController } {
  TestBed.resetTestingModule();
  TestBed.configureTestingModule({
    providers: [
      provideHttpClient(),
      provideHttpClientTesting(),
      { provide: API_BASE_URL, useValue: API },
    ],
  });
  return { cart: TestBed.inject(CartStore), backend: TestBed.inject(HttpTestingController) };
}

const product = (price: number, stock: number, id = 'v1') => ({
  data: { slug: 'monstera', variants: [{ id, label: 'Mediana', price, stock }] },
});

describe('CartStore', () => {
  beforeEach(() => localStorage.clear());

  it('adds lines of the same size and survives a reload', () => {
    const { cart } = setup();

    cart.add(monstera, 1);
    cart.add(monstera, 2);

    const reloaded = setup().cart;
    expect(reloaded.lines()).toHaveLength(1);
    expect(reloaded.count()).toBe(3);
    expect(reloaded.subtotal()).toBe(55.5);
  });

  it('never goes over the stock', () => {
    const { cart } = setup();

    cart.add(monstera, 4);
    cart.add(monstera, 4);
    cart.setQuantity('v1', 99);

    expect(cart.count()).toBe(6);
  });

  it('removes a line when its quantity reaches zero', () => {
    const { cart } = setup();
    cart.add(monstera, 1);

    cart.setQuantity('v1', 0);

    expect(cart.lines()).toEqual([]);
  });

  it('starts empty with damaged data and keeps working without storage', () => {
    localStorage.setItem('cv_cart', '{"no":"es una lista"');
    expect(setup().cart.lines()).toEqual([]);
    localStorage.setItem('cv_cart', '[{"variantId":1}, null]');
    expect(setup().cart.lines()).toEqual([]);

    const blocked = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('quota');
    });
    const { cart } = setup();
    cart.add(monstera, 1);
    expect(cart.count()).toBe(1);
    blocked.mockRestore();
  });

  it('tells what changed when it checks the prices again', () => {
    const { cart, backend } = setup();
    cart.add(monstera, 4);
    let notices: string[] = [];

    cart.revalidate().subscribe((result) => (notices = result));
    backend.expectOne(`${API}/store/products/monstera`).flush(product(20, 2));

    expect(cart.lines()[0]).toMatchObject({ price: 20, quantity: 2, stock: 2 });
    expect(notices.join(' ')).toContain('$20.00');
    expect(notices.join(' ')).toContain('quedan 2');
  });

  it('drops plants that are hidden or sold out, and keeps them when offline', () => {
    const { cart, backend } = setup();
    cart.add(monstera, 1);
    cart.add({ ...monstera, variantId: 'v2', productSlug: 'potus', productName: 'Potus' }, 1);
    cart.add({ ...monstera, variantId: 'v3', productSlug: 'aloe', productName: 'Aloe' }, 1);
    let notices: string[] = [];

    cart.revalidate().subscribe((result) => (notices = result));
    backend.expectOne(`${API}/store/products/monstera`).flush(product(18.5, 0));
    backend.expectOne(`${API}/store/products/potus`).flush(null, { status: 404, statusText: 'x' });
    backend.expectOne(`${API}/store/products/aloe`).error(new ProgressEvent('error'));

    expect(cart.lines().map((l) => l.productName)).toEqual(['Aloe']);
    expect(notices).toHaveLength(2);
  });
});
