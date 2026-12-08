import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { API_BASE_URL } from '@core/config/api-config.token';
import { CatalogPage } from './catalog-page';

const API = 'http://api.test/api/v1';
const item = (name: string, inStock: boolean) => ({
  name,
  slug: name.toLowerCase(),
  categoryName: 'Interior',
  minPrice: 4.5,
  inStock,
  lowStock: false,
  imageUrl: null,
});

describe('CatalogPage', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: API_BASE_URL, useValue: API },
      ],
    });
  });

  it('asks the server with the search and category of the URL and marks what is sold out', async () => {
    const backend = TestBed.inject(HttpTestingController);
    const fixture = TestBed.createComponent(CatalogPage);
    fixture.componentRef.setInput('q', 'po');
    fixture.componentRef.setInput('category', 'interior');
    fixture.detectChanges();

    backend
      .expectOne(`${API}/store/categories`)
      .flush({ data: [{ name: 'Interior', slug: 'interior' }] });
    const request = backend.expectOne((r) => r.url === `${API}/store/products`);
    expect(request.request.params.get('search')).toBe('po');
    expect(request.request.params.get('category')).toBe('interior');
    request.flush({
      data: { items: [item('Potus', true), item('Hibisco', false)], totalCount: 2 },
    });
    await fixture.whenStable();

    const text = fixture.nativeElement.textContent as string;
    expect(text).toContain('Potus');
    expect(text).toContain('Agotado');
    expect(fixture.nativeElement.querySelectorAll('a[href="/catalog/potus"]')).toHaveLength(1);
  });
});
