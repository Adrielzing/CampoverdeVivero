import { TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { CatalogApi } from './catalog.api';
import { CATALOG_MOCK } from './catalog.mock';
import { CatalogStore } from './catalog.store';

describe('CatalogStore', () => {
  const getProducts = vi.fn();
  let store: CatalogStore;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [{ provide: CatalogApi, useValue: { getProducts } }],
    });
    store = TestBed.inject(CatalogStore);
  });

  it('stores the loaded products', () => {
    getProducts.mockReturnValue(of(CATALOG_MOCK));
    store.load();

    expect(store.products()).toEqual(CATALOG_MOCK);
    expect(store.loading()).toBe(false);
    expect(store.isEmpty()).toBe(false);
  });

  it('flags the failure without reporting an empty catalog', () => {
    getProducts.mockReturnValue(throwError(() => new Error('offline')));
    store.load();

    expect(store.failed()).toBe(true);
    expect(store.loading()).toBe(false);
    expect(store.isEmpty()).toBe(false);
  });
});
